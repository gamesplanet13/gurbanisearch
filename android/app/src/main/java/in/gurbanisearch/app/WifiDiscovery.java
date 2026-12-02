package in.gurbanisearch.app;

import android.app.Activity;
import android.content.Context;
import android.net.ConnectivityManager;
import android.net.LinkAddress;
import android.net.LinkProperties;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.wifi.WifiManager;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.os.Build;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.net.InetSocketAddress;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONObject;

/** Discovers Gurbani displays on the local Wi-Fi network; media stays on PeerJS. */
public final class WifiDiscovery {
    private static final int PORT = 46823;
    private static final String QUERY = "GURBANI_FIND_V1:";
    private static final String SERVICE_TYPE = "_gurbani-tv._udp.";
    private static final Pattern SERVICE_NAME = Pattern.compile("Gurbani (projection|book) ([0-9]{5}) (.+)");
    private final Activity activity;
    private final NsdManager nsd;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private NsdManager.RegistrationListener registration;
    private NsdManager.DiscoveryListener discovery;
    private String advertisedService;
    private final WebView web;
    private final String role;
    private volatile boolean running = true;
    private volatile boolean scanning = false;
    private volatile String code = "";
    private volatile String deviceName = "";
    private volatile DatagramSocket listener;
    private boolean listening;

    WifiDiscovery(Activity activity, WebView web, String role) {
        this.activity = activity; this.web = web; this.role = role;
        nsd = activity.getSystemService(NsdManager.class);
    }
    private static boolean advertises(String role) {
        return "projection".equals(role) || "book".equals(role) || "camera".equals(role);
    }
    private void callback(String js) {
        activity.runOnUiThread(() -> { if (running && !activity.isFinishing()) web.evaluateJavascript(js, null); });
    }
    @JavascriptInterface public void advertise(String value, String name) {
        if (!advertises(role) || value == null || !value.matches("[0-9]{5}")) return;
        code = value;
        deviceName = name == null ? "" : name.trim().substring(0, Math.min(name.trim().length(), 50));
        listen();
        if (!"camera".equals(role)) handler.post(this::registerService);
    }
    @JavascriptInterface public void search() {
        if (!("controller".equals(role) || "searcher".equals(role))) return;
        synchronized (this) { if (scanning || !running) return; scanning = true; }
        handler.post(this::discoverServices);
        new Thread(() -> {
            String error = "";
            List<ScanSocket> sockets = new ArrayList<>();
            try {
                openLanSockets(sockets);
                if (sockets.isEmpty()) {
                    // mDNS can still see receivers on interfaces Android does not expose as a LAN Network.
                    SystemClock.sleep(7500);
                } else {
                    scan(sockets);
                }
            } catch (Exception e) {
                android.util.Log.w("GurbaniWifi", "Wi-Fi scan failed", e);
                error = "Wi-Fi scan could not start: " + e.getClass().getSimpleName();
            } finally {
                for (ScanSocket socket : sockets) socket.socket.close();
                String message = error;
                handler.post(() -> {
                    stopDiscovery();
                    scanning = false;
                    callback("if(window.gbWifiFinished)window.gbWifiFinished(" + JSONObject.quote(message) + ")");
                });
            }
        }, "gurbani-wifi-search").start();
    }

    private void registerService() {
        if (!running || nsd == null) return;
        String label = deviceName.isEmpty() ? Build.MODEL : deviceName;
        label = label == null ? "" : label.replaceAll("[\\p{Cntrl}]+", " ").trim();
        if (label.isEmpty()) label = "Android TV";
        while (label.getBytes(StandardCharsets.UTF_8).length > 30) {
            label = label.substring(0, label.offsetByCodePoints(label.length(), -1));
        }
        String name = "Gurbani " + role + " " + code + " " + label;
        if (name.equals(advertisedService)) return;
        unregisterService();
        NsdServiceInfo info = new NsdServiceInfo();
        info.setServiceName(name);
        info.setServiceType(SERVICE_TYPE);
        info.setPort(PORT);
        NsdManager.RegistrationListener listener = new NsdManager.RegistrationListener() {
            @Override public void onServiceRegistered(NsdServiceInfo service) {}
            @Override public void onServiceUnregistered(NsdServiceInfo service) {}
            @Override public void onUnregistrationFailed(NsdServiceInfo service, int error) {}
            @Override public void onRegistrationFailed(NsdServiceInfo service, int error) {
                handler.post(() -> { if (registration == this) unregisterService(); });
            }
        };
        try {
            nsd.registerService(info, NsdManager.PROTOCOL_DNS_SD, listener);
            registration = listener;
            advertisedService = name;
        } catch (RuntimeException failure) {
            android.util.Log.w("GurbaniWifi", "mDNS registration unavailable", failure);
        }
    }

    private void unregisterService() {
        NsdManager.RegistrationListener listener = registration;
        registration = null;
        advertisedService = null;
        if (listener != null) {
            try { nsd.unregisterService(listener); }
            catch (RuntimeException ignored) { }
        }
    }

    private void discoverServices() {
        if (!running || nsd == null || discovery != null) return;
        NsdManager.DiscoveryListener listener = new NsdManager.DiscoveryListener() {
            @Override public void onDiscoveryStarted(String type) {}
            @Override public void onDiscoveryStopped(String type) {}
            @Override public void onStartDiscoveryFailed(String type, int error) {
                handler.post(() -> { if (discovery == this) stopDiscovery(); });
            }
            @Override public void onStopDiscoveryFailed(String type, int error) {}
            @Override public void onServiceLost(NsdServiceInfo service) {}
            @Override public void onServiceFound(NsdServiceInfo service) {
                Matcher name = SERVICE_NAME.matcher(service.getServiceName());
                if (!name.matches()) return;
                String kind = name.group(1), code = name.group(2), label = name.group(3);
                handler.post(() -> {
                    if (discovery == this) reportDisplay(code, label, kind, false);
                });
            }
        };
        try {
            nsd.discoverServices(SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, listener);
            discovery = listener;
        } catch (RuntimeException failure) {
            android.util.Log.w("GurbaniWifi", "mDNS discovery unavailable", failure);
        }
    }

    private void stopDiscovery() {
        NsdManager.DiscoveryListener listener = discovery;
        discovery = null;
        if (listener != null) {
            try { nsd.stopServiceDiscovery(listener); }
            catch (RuntimeException ignored) { }
        }
    }

    private void reportDisplay(String code, String name, String kind, boolean preferred) {
        callback("if(window.gbWifiFound)window.gbWifiFound(" + JSONObject.quote(code) + ","
                + JSONObject.quote(name) + "," + JSONObject.quote(kind) + "," + preferred + ")");
    }

    private void openLanSockets(List<ScanSocket> sockets) {
        ConnectivityManager manager = activity.getSystemService(ConnectivityManager.class);
        if (manager == null) return;
        for (Network network : manager.getAllNetworks()) {
            NetworkCapabilities capabilities = manager.getNetworkCapabilities(network);
            LinkProperties links = manager.getLinkProperties(network);
            if (capabilities == null || links == null || !(capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                    || capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))) continue;
            for (LinkAddress link : links.getLinkAddresses()) {
                InetAddress address = link.getAddress();
                int prefix = link.getPrefixLength();
                if (!(address instanceof Inet4Address) || prefix < 1 || prefix > 30
                        || address.isLoopbackAddress() || address.isLinkLocalAddress()) continue;
                try {
                    DatagramSocket socket = new DatagramSocket(null);
                    try {
                        // Keep local packets on Wi-Fi even when Android defaults to mobile data.
                        network.bindSocket(socket);
                        socket.bind(new InetSocketAddress(address, 0));
                        socket.setBroadcast(true);
                        socket.setSoTimeout(250);
                        sockets.add(new ScanSocket(socket, broadcastFor(address, prefix)));
                    } catch (IOException | RuntimeException failure) {
                        socket.close();
                        throw failure;
                    }
                } catch (IOException | RuntimeException failure) {
                    android.util.Log.w("GurbaniWifi", "Could not open LAN scan socket", failure);
                }
                break;
            }
        }
    }

    static InetAddress broadcastFor(InetAddress address, int prefix) throws IOException {
        byte[] bytes = address.getAddress();
        for (int i = 0; i < bytes.length; i++) {
            int bits = Math.max(0, Math.min(8, prefix - (8 * i)));
            bytes[i] = (byte) (bytes[i] | ((1 << (8 - bits)) - 1));
        }
        return InetAddress.getByAddress(bytes);
    }

    private void scan(List<ScanSocket> sockets) throws IOException {
        String nonce = UUID.randomUUID().toString();
        byte[] query = (QUERY + nonce).getBytes(StandardCharsets.UTF_8);
        byte[] data = new byte[1200];
        InetAddress limitedBroadcast = InetAddress.getByName("255.255.255.255");
        long until = SystemClock.elapsedRealtime() + 7500, next = 0;
        IOException lastFailure = null;
        while (running && SystemClock.elapsedRealtime() < until) {
            if (SystemClock.elapsedRealtime() >= next) {
                boolean sent = false;
                for (ScanSocket target : sockets) {
                    for (InetAddress address : new InetAddress[]{target.broadcast, limitedBroadcast}) {
                        try {
                            target.socket.send(new DatagramPacket(query, query.length, address, PORT));
                            sent = true;
                        } catch (IOException failure) {
                            lastFailure = failure;
                        }
                    }
                }
                if (!sent && lastFailure != null) throw lastFailure;
                next = SystemClock.elapsedRealtime() + 1400;
            }
            for (ScanSocket target : sockets) {
                DatagramPacket packet = new DatagramPacket(data, data.length);
                try {
                    target.socket.receive(packet);
                    JSONObject reply = new JSONObject(new String(packet.getData(), 0, packet.getLength(), StandardCharsets.UTF_8));
                    String c = reply.optString("code", ""), n = reply.optString("name", "Projection"), k = reply.optString("role", "");
                    if (!nonce.equals(reply.optString("nonce")) || !"GURBANI_DISPLAY_V1".equals(reply.optString("type"))
                            || !c.matches("[0-9]{5}") || !("book".equals(k) || "projection".equals(k))) continue;
                    n = n.substring(0, Math.min(80, n.length()));
                    reportDisplay(c, n, k, true);
                } catch (SocketTimeoutException | org.json.JSONException ignored) { }
                catch (IOException failure) {
                    if (sockets.size() == 1) throw failure;
                }
            }
        }
    }

    private static final class ScanSocket {
        final DatagramSocket socket;
        final InetAddress broadcast;

        ScanSocket(DatagramSocket socket, InetAddress broadcast) {
            this.socket = socket;
            this.broadcast = broadcast;
        }
    }

    private synchronized void listen() {
        if (!running || listening) return;
        listening = true;
        new Thread(() -> {
            WifiManager.MulticastLock lock = null;
            try {
                WifiManager wifi = (WifiManager) activity.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                if (wifi != null) { try { lock = wifi.createMulticastLock("gurbani-discovery"); lock.setReferenceCounted(false); lock.acquire(); } catch (Exception e) { android.util.Log.w("GurbaniWifi", "Wi-Fi lock unavailable", e); } }
                DatagramSocket sock = new DatagramSocket(null); listener = sock;
                sock.setReuseAddress(true); sock.setBroadcast(true); sock.bind(new InetSocketAddress(PORT)); sock.setSoTimeout(1000);
                while (running) {
                    try {
                        byte[] data = new byte[512]; DatagramPacket request = new DatagramPacket(data, data.length); sock.receive(request);
                        String text = new String(request.getData(), 0, request.getLength(), StandardCharsets.UTF_8);
                        String currentCode = code;
                        if (!text.startsWith(QUERY) || !currentCode.matches("[0-9]{5}")) continue;
                        String nonce = text.substring(QUERY.length());
                        if (!nonce.matches("[a-f0-9-]{36}")) continue;
                        String model = Build.MODEL == null ? "Android" : Build.MODEL;
                        String label = deviceName.isEmpty() ? ("book".equals(role) ? "Book View" : "Projection") : deviceName;
                        if ("camera".equals(role)) label = "Camera - " + (deviceName.isEmpty() ? model : deviceName);
                        if (!label.toLowerCase().contains(model.toLowerCase())) label += " · " + model;
                        if (label.length() > 80) label = label.substring(0,80);
                        JSONObject reply = new JSONObject(); reply.put("type", "GURBANI_DISPLAY_V1"); reply.put("nonce", nonce); reply.put("code", currentCode); reply.put("name", label); reply.put("role", "camera".equals(role) ? "projection" : role);
                        byte[] out = reply.toString().getBytes(StandardCharsets.UTF_8);
                        sock.send(new DatagramPacket(out, out.length, request.getAddress(), request.getPort()));
                    } catch (SocketTimeoutException ignored) {} catch (org.json.JSONException ignored) {}
                }
            } catch (Exception e) { android.util.Log.w("GurbaniWifi", "Discovery listener unavailable", e); }
            finally {
                if (listener != null) listener.close();
                if (lock != null && lock.isHeld()) lock.release();
                synchronized (this) { listening = false; }
            }
        }, "gurbani-wifi-listen").start();
    }
    void close() {
        running = false;
        unregisterService();
        stopDiscovery();
        if (listener != null) listener.close();
    }
}

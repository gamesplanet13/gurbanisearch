package in.gurbanisearch.app;

import android.Manifest;
import android.app.AlertDialog;
import android.bluetooth.BluetoothManager;
import android.net.wifi.WifiManager;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import com.google.android.gms.common.ConnectionResult;
import com.google.android.gms.common.GoogleApiAvailability;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.nearby.connection.ConnectionsStatusCodes;
import com.google.android.gms.nearby.Nearby;
import com.google.android.gms.nearby.connection.AdvertisingOptions;
import com.google.android.gms.nearby.connection.ConnectionInfo;
import com.google.android.gms.nearby.connection.ConnectionLifecycleCallback;
import com.google.android.gms.nearby.connection.ConnectionResolution;
import com.google.android.gms.nearby.connection.ConnectionsClient;
import com.google.android.gms.nearby.connection.DiscoveredEndpointInfo;
import com.google.android.gms.nearby.connection.DiscoveryOptions;
import com.google.android.gms.nearby.connection.EndpointDiscoveryCallback;
import com.google.android.gms.nearby.connection.Payload;
import com.google.android.gms.nearby.connection.PayloadCallback;
import com.google.android.gms.nearby.connection.PayloadTransferUpdate;
import com.google.android.gms.nearby.connection.Strategy;

import org.json.JSONObject;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;

/** Encrypted, router-free transport for the existing Gurbani display messages. */
final class NearbyDisplays {
    static final int PERMISSION_REQUEST = 3806;
    private static final String SERVICE = "in.gurbanisearch.displays.v1";
    private static final Strategy STRATEGY = Strategy.P2P_CLUSTER;
    private static final int HEADER = 12;
    private static final int CHUNK = 24 * 1024;
    private static final int MAX_PARTS = 48;
    private final MainActivity activity;
    private final WebView web;
    private final String role;
    private final boolean controller;
    private final ConnectionsClient client;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Map<String, String> endpoints = new HashMap<>();
    private final Map<String, String> pending = new HashMap<>();
    private final Set<String> connected = new HashSet<>();
    private final Map<String, AlertDialog> dialogs = new HashMap<>();
    private final Map<String, Map<Long, Incoming>> receiving = new HashMap<>();
    private boolean closed;
    private boolean autoAccept = true;
    private boolean requesting;
    private boolean startingDiscovery;
    private boolean discovering;
    private boolean bluetoothScan;
    private final Runnable emptyScanNotice = () -> {
        if (!discovering || !endpoints.isEmpty() || !pending.isEmpty() || !connected.isEmpty()) return;
        if (!bluetoothScan && bluetoothOn()) {
            restartDiscovery(true);
            return;
        }
        status("No Nearby TV found. On the TV, open Projection or Granth View and check the Nearby pairing status.");

    };
    private boolean permissionDeclined;
    private String advertisement;
    private String advertised;
    private boolean advertisingStarting;
    private boolean advertisingRestarting;
    private int advertisingRetries;
    private final Runnable retryAdvertising = this::retryAdvertising;

    private void retryAdvertising() {
        if (ready(false)) startAdvertising();
    }

    NearbyDisplays(MainActivity activity, WebView web, String role) {
        this.activity = activity;
        this.web = web;
        this.role = role;
        controller = "controller".equals(role);
        client = Nearby.getConnectionsClient(activity);
    }

    private void event(String event, String id, String value) {
        if (!closed && activity.isNearbyPage()) {
            web.evaluateJavascript("window.gbNearbyEvent && window.gbNearbyEvent("
                    + JSONObject.quote(event) + "," + JSONObject.quote(id) + ","
                    + JSONObject.quote(value) + ")", null);
        }
    }

    private void status(String value) {
        event("status", "", value);
    }

    private String[] permissions() {
        if (Build.VERSION.SDK_INT >= 33) {
            return new String[]{Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT,
                    Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.NEARBY_WIFI_DEVICES};
        }
        if (Build.VERSION.SDK_INT >= 31) {
            return new String[]{Manifest.permission.BLUETOOTH_ADVERTISE, Manifest.permission.BLUETOOTH_CONNECT,
                    Manifest.permission.BLUETOOTH_SCAN, Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION};
        }
        if (Build.VERSION.SDK_INT >= 29) {
            return new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION};
        }
        return new String[]{Manifest.permission.ACCESS_COARSE_LOCATION};
    }

    private boolean ready(boolean ask) {
        if (closed || !activity.isNearbyPage()) return false;
        GoogleApiAvailability availability = GoogleApiAvailability.getInstance();
        int playServices = availability.isGooglePlayServicesAvailable(activity);
        if (playServices != ConnectionResult.SUCCESS) {
            status("Nearby unavailable on this device: " + availability.getErrorString(playServices)
                    + ". Keep Google Play services enabled and updated. Same-network Wi-Fi search is available.");
            return false;
        }
        String[] permissions = permissions();
        for (String permission : permissions) {
            if (activity.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED) continue;
            if (ask && !requesting && !permissionDeclined) {
                requesting = true;
                status("Allow the Android permissions prompt to start Nearby pairing.");
                activity.requestPermissions(permissions, PERMISSION_REQUEST);
            } else if (!requesting) {
                status("Allow Nearby device permissions to connect locally.");
            }
            return false;
        }
        return true;
    }

    void permissionsChanged() {
        requesting = false;
        if (!ready(false)) {
            permissionDeclined = true;
            return;
        }
        if (controller) startDiscovery();
        else startAdvertising();
    }

    @JavascriptInterface public void advertise(String code, String name, boolean retry) {
        if (controller || code == null || !code.matches("[0-9]{5}")) return;
        activity.runOnUiThread(() -> {
            String label = name == null || name.trim().isEmpty() ? role : name.trim();
            String model = Build.MODEL == null ? "" : Build.MODEL;
            if (!model.isEmpty() && !label.contains(model)) label += " · " + model;
            while (label.getBytes(StandardCharsets.UTF_8).length > 60) {
                label = label.substring(0, label.offsetByCodePoints(label.length(), -1));
            }
            advertisement = role + "|" + code + "|" + label;
            if (retry) {
                permissionDeclined = false;
                advertisingRetries = 0;
                handler.removeCallbacks(retryAdvertising);
            }
            if (!ready(true)) return;
            if (!bluetoothOn() && !wifiOn()) {
                status("Turn on Wi-Fi or Bluetooth on this device to make it available for Nearby.");
                return;
            }
            if (retry && advertised != null && !advertisingStarting && !advertisingRestarting) {
                client.stopAdvertising();
                advertised = null;
                advertisingRestarting = true;
                handler.postDelayed(() -> {
                    advertisingRestarting = false;
                    if (ready(false)) startAdvertising();
                }, 500);
                return;
            }
            startAdvertising();
        });
    }

    private void startAdvertising() {
        if (closed || advertisement == null || advertisement.equals(advertised) || advertisingStarting || advertisingRestarting) return;
        handler.removeCallbacks(retryAdvertising);
        if (advertised != null) client.stopAdvertising();
        String value = advertisement;
        advertised = value;
        advertisingStarting = true;
        client.startAdvertising(value, SERVICE, lifecycle,
                new AdvertisingOptions.Builder().setStrategy(STRATEGY).build())
                .addOnSuccessListener(unused -> {
                    if (closed) return;
                    advertisingStarting = false;
                    advertisingRetries = 0;
                    if (value.equals(advertised)) status("Ready for Nearby Control");
                    if (!closed && !value.equals(advertisement)) startAdvertising();
                })
                .addOnFailureListener(e -> {
                    advertisingStarting = false;
                    if (closed || !value.equals(advertised)) return;
                    advertised = null;
                    if (statusCode(e) == ConnectionsStatusCodes.STATUS_ALREADY_ADVERTISING) client.stopAdvertising();
                    status(nearbyError("TV advertising", e));
                    if (!(e instanceof SecurityException) && advertisingRetries++ < 3) {
                        handler.postDelayed(retryAdvertising, 2000L * advertisingRetries);
                    }
                });
    }

    @JavascriptInterface public void search() {
        if (!controller) return;
        activity.runOnUiThread(() -> {
            permissionDeclined = false;
            if (ready(true)) startDiscovery();
        });
    }

    private boolean bluetoothOn() {
        BluetoothManager manager = activity.getSystemService(BluetoothManager.class);
        try {
            return manager != null && manager.getAdapter() != null && manager.getAdapter().isEnabled();
        } catch (SecurityException denied) {
            return false;
        }
    }

    private boolean wifiOn() {
        WifiManager manager = (WifiManager) activity.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        return manager != null && manager.isWifiEnabled();
    }

    private void startDiscovery() {
        if (startingDiscovery) return;
        if (!bluetoothOn() && !wifiOn()) {
            status("Turn on Wi-Fi and Bluetooth, then tap Connect TV. Joining a Wi-Fi network is optional.");
            return;
        }
        restartDiscovery(false);
    }

    private void restartDiscovery(boolean useBluetooth) {
        startingDiscovery = true;
        bluetoothScan = useBluetooth;
        handler.removeCallbacks(emptyScanNotice);
        if (discovering) {
            client.stopDiscovery();
            discovering = false;
            handler.postDelayed(() -> discover(true), 500);
        } else {
            discover(true);
        }
    }

    private static int statusCode(Exception error) {
        return error instanceof ApiException ? ((ApiException) error).getStatusCode() : -1;
    }

    private String nearbyError(String operation, Exception error) {
        int code = statusCode(error);
        android.util.Log.w("GurbaniNearby", operation + " failed (" + code + ")", error);
        String reason = code < 0 ? error.getClass().getSimpleName()
                : ConnectionsStatusCodes.getStatusCodeString(code) + " " + code;
        if (error instanceof SecurityException || reason.contains("MISSING_PERMISSION")) {
            return operation + " needs permission. Allow Nearby devices in Android app settings (" + reason + ").";
        }
        if (code == ConnectionsStatusCodes.STATUS_BLUETOOTH_ERROR || !bluetoothOn() || !wifiOn()) {
            return operation + " could not start. Turn on Wi-Fi and Bluetooth and try again (" + reason + ").";
        }
        return operation + " could not start (" + reason + ").";
    }

    private void discover(boolean canRetry) {
        if (!ready(false)) {
            startingDiscovery = false;
            return;
        }
        endpoints.clear();
        event("clear", "", "");
        status(bluetoothScan ? "Trying a Bluetooth Nearby scan…" : "Searching for nearby Gurbani TVs…");
        client.startDiscovery(SERVICE, discovery,
                new DiscoveryOptions.Builder().setStrategy(STRATEGY).setLowPower(bluetoothScan).build())
                .addOnSuccessListener(unused -> {
                    if (closed) return;
                    startingDiscovery = false;
                    discovering = true;
                    handler.postDelayed(emptyScanNotice, 12000);
                })
                .addOnFailureListener(error -> {
                    if (closed) return;
                    int code = statusCode(error);
                    if (canRetry && (code == ConnectionsStatusCodes.STATUS_ALREADY_DISCOVERING
                            || code == ConnectionsStatusCodes.STATUS_BLUETOOTH_ERROR)) {
                        client.stopDiscovery();
                        handler.postDelayed(() -> discover(false), 700);
                        return;
                    }
                    startingDiscovery = false;
                    if (!bluetoothScan && bluetoothOn() && code == ConnectionsStatusCodes.STATUS_BLUETOOTH_ERROR) {
                        restartDiscovery(true);
                        return;
                    }
                    status(nearbyError("Nearby scan", error));
                });
    }

    private final EndpointDiscoveryCallback discovery = new EndpointDiscoveryCallback() {
        @Override public void onEndpointFound(String id, DiscoveredEndpointInfo info) {
            String name = info.getEndpointName();
            if (!SERVICE.equals(info.getServiceId()) || !name.matches("(projection|book)\\|[0-9]{5}\\|.{1,80}")) return;
            if (closed) return;
            endpoints.put(id, name);
            event("found", id, name);
            status("Select a TV to connect.");
        }
        @Override public void onEndpointLost(String id) {
            endpoints.remove(id);
            event("lost", id, "");
        }
    };

    @JavascriptInterface public void setAutoAccept(boolean value) {
        activity.runOnUiThread(() -> {
            if (!controller && !closed && activity.isNearbyPage()) autoAccept = value;
        });
    }

    @JavascriptInterface public void connect(String id) {
        if (!controller) return;
        activity.runOnUiThread(() -> {
            String display = endpoints.get(id);
            if (!ready(false) || display == null || connected.contains(id) || pending.containsKey(id)) return;
            pending.put(id, display);
            status("Connecting to nearby display…");
            client.requestConnection("Gurbani Control", id, lifecycle)
                    .addOnFailureListener(e -> connectionFailed(id));
        });
    }

    private final ConnectionLifecycleCallback lifecycle = new ConnectionLifecycleCallback() {
        @Override public void onConnectionInitiated(String id, ConnectionInfo info) {
            if (closed || !activity.isNearbyPage() || (controller && (!pending.containsKey(id) || info.isIncomingConnection()))
                    || (!controller && !info.isIncomingConnection())) {
                client.rejectConnection(id);
                return;
            }
             AlertDialog.Builder pairing = new AlertDialog.Builder(activity)
                    .setTitle("ਨੇੜਲੀ ਸਕ੍ਰੀਨ ਜੋੜੋ · Nearby pairing")
                    .setNegativeButton("Cancel", (d, w) -> client.rejectConnection(id))
                    .setOnCancelListener(d -> client.rejectConnection(id));
            String digits = info.getAuthenticationDigits();
            if (controller) {
                pairing.setMessage("ਦੂਜੀ ਸਕ੍ਰੀਨ ’ਤੇ ਵੀ ਇਹੋ ਕੋਡ ਹੋਵੇ ਤਾਂ ਹੀ ਜੋੜੋ।\n"
                                + "Confirm only if the other screen shows the same code.\n\n" + digits)
                        .setPositiveButton("ਜੋੜੋ · Confirm", (d, w) -> acceptNearby(id));
            } else if (autoAccept) {
                pairing.setMessage("ਕੰਟਰੋਲ ਐਪ ’ਤੇ ਇਹ ਕੋਡ ਮਿਲਾਓ।\n"
                        + "Match this code in the Control app. The TV accepts automatically.\n\n" + digits);
            } else {
                pairing.setMessage("ਕੰਟਰੋਲ ਐਪ ’ਤੇ ਇਹ ਕੋਡ ਮਿਲਾਓ।\n"
                        + "Match this code in the Control app, then confirm on both devices.\n\n" + digits)
                        .setPositiveButton("ਜੋੜੋ · Confirm", (d, w) -> acceptNearby(id));
            }
            AlertDialog dialog = pairing.create();
            dialogs.put(id, dialog);
            dialog.show();
            if (!controller && autoAccept) acceptNearby(id);
        }

        @Override public void onConnectionResult(String id, ConnectionResolution result) {
            AlertDialog dialog = dialogs.remove(id);
            if (dialog != null) dialog.dismiss();
            if (closed) return;
            String display = pending.remove(id);
            if (!result.getStatus().isSuccess()) {
                connectionFailed(id);
                return;
            }
            connected.add(id);
            event("open", id, display == null ? "" : display);
        }

        @Override public void onDisconnected(String id) {
            pending.remove(id);
            connected.remove(id);
            receiving.remove(id);
            AlertDialog dialog = dialogs.remove(id);
            if (dialog != null) dialog.dismiss();
            event("close", id, "");
        }
    };

    private void acceptNearby(String id) {
        client.acceptConnection(id, payloads).addOnFailureListener(error -> connectionFailed(id));
    }

    private void connectionFailed(String id) {
        AlertDialog dialog = dialogs.remove(id);
        if (dialog != null) dialog.dismiss();
        pending.remove(id);
        event("close", id, "");
        status("Nearby pairing did not complete. Try the display again.");
    }

    @JavascriptInterface public void disconnect(String id) {
        activity.runOnUiThread(() -> {
            if (connected.remove(id)) {
                receiving.remove(id);
                client.disconnectFromEndpoint(id);
                event("close", id, "");
            }
        });
    }

    @JavascriptInterface public void send(String id, String message) {
        if (message == null || message.length() > CHUNK * MAX_PARTS) return;
        activity.runOnUiThread(() -> {
            if (!activity.isNearbyPage() || !connected.contains(id)) return;
            byte[] data = message.getBytes(StandardCharsets.UTF_8);
            int count = (data.length + CHUNK - 1) / CHUNK;
            if (count < 1 || count > MAX_PARTS) return;
            long sequence = ThreadLocalRandom.current().nextLong();
            for (int index = 0; index < count; index++) {
                int offset = index * CHUNK;
                int length = Math.min(CHUNK, data.length - offset);
                ByteBuffer frame = ByteBuffer.allocate(HEADER + length);
                frame.putLong(sequence).putShort((short) index).putShort((short) count).put(data, offset, length);
                client.sendPayload(id, Payload.fromBytes(frame.array()))
                        .addOnFailureListener(e -> disconnect(id));
            }
        });
    }

    private final PayloadCallback payloads = new PayloadCallback() {
        @Override public void onPayloadReceived(String id, Payload payload) {
            byte[] bytes = payload.asBytes();
            if (!connected.contains(id) || bytes == null || bytes.length <= HEADER || bytes.length > HEADER + CHUNK) return;
            ByteBuffer frame = ByteBuffer.wrap(bytes);
            long sequence = frame.getLong();
            int index = frame.getShort(), count = frame.getShort();
            if (count < 1 || count > MAX_PARTS || index < 0 || index >= count) return;
            Map<Long, Incoming> fragments = receiving.get(id);
            if (fragments == null) {
                fragments = new HashMap<>();
                receiving.put(id, fragments);
            }
            final Map<Long, Incoming> messages = fragments;
            Incoming message = messages.get(sequence);
            if (message == null) {
                if (messages.size() >= 4) return;
                message = new Incoming(count);
                messages.put(sequence, message);
                handler.postDelayed(() -> messages.remove(sequence), 15000);
            }
            if (message.parts.length != count || message.parts[index] != null) return;
            byte[] part = new byte[frame.remaining()];
            frame.get(part);
            message.parts[index] = part;
            message.size += part.length;
            if (++message.received != count) return;
            messages.remove(sequence);
            ByteBuffer assembled = ByteBuffer.allocate(message.size);
            for (byte[] chunk : message.parts) assembled.put(chunk);
            event("data", id, new String(assembled.array(), StandardCharsets.UTF_8));
        }
        @Override public void onPayloadTransferUpdate(String id, PayloadTransferUpdate update) {}
    };

    private static final class Incoming {
        final byte[][] parts;
        int received;
        int size;
        Incoming(int count) { parts = new byte[count][]; }
    }

    void close() {
        closed = true;
        handler.removeCallbacksAndMessages(null);
        for (AlertDialog dialog : dialogs.values()) dialog.dismiss();
        dialogs.clear();
        client.stopDiscovery();
        client.stopAdvertising();
        client.stopAllEndpoints();
        pending.clear();
        connected.clear();
        receiving.clear();
    }
}

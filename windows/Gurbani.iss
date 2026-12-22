#define AppName "Gurbani Search"
#define AppVersion "2026.12.23.1"
[Setup]
AppId={{E6864244-BE4E-4758-8D99-67FE21A24A19}
AppName={#AppName}
AppVersion={#AppVersion}
AppPublisher=Games Planet
AppPublisherURL=https://github.com/gamesplanet13/gurbanisearch
DefaultDirName={localappdata}\Programs\Gurbani Search
DefaultGroupName=Gurbani Search
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\setup
OutputBaseFilename=Gurbani-Setup-x64
SetupIconFile=controller.ico
UninstallDisplayIcon={app}\Gurbani.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
CloseApplications=yes
RestartApplications=no
[Tasks]
Name: desktopicon; Description: "Create a desktop shortcut"; GroupDescription: "Shortcuts:"
[Files]
Source: "..\dist\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{group}\Gurbani Search"; Filename: "{app}\Gurbani.exe"
Name: "{group}\Gurbani Controller"; Filename: "{app}\Gurbani.exe"; Parameters: "controller"
Name: "{group}\Gurbani Searcher"; Filename: "{app}\Gurbani.exe"; Parameters: "searcher"
Name: "{group}\Projection View"; Filename: "{app}\Gurbani.exe"; Parameters: "projection"
Name: "{group}\Granth View"; Filename: "{app}\Gurbani.exe"; Parameters: "book"
Name: "{group}\Sangat View"; Filename: "{app}\Gurbani.exe"; Parameters: "sangat"
Name: "{autodesktop}\Gurbani Search"; Filename: "{app}\Gurbani.exe"; Tasks: desktopicon
[Run]
Filename: "{app}\Gurbani.exe"; Description: "Open Gurbani Search"; Flags: nowait postinstall skipifsilent

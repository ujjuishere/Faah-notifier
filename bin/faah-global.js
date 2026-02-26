#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const os = require("os");

const command = process.argv[2];
const argument = process.argv[3];

const homeDir = os.homedir();
const configDir = path.join(homeDir, ".faah");
const configPath = path.join(configDir, "config.json");
const soundsDir = path.join(__dirname, "../sounds");

function ensureConfig() {
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir);
  }

  if (!fs.existsSync(configPath)) {
    fs.writeFileSync(
      configPath,
      JSON.stringify(
        {
          enabled: true,
          sound: "chicken-on-tree-screaming.mp3"
        },
        null,
        2
      )
    );
  }
}

function install() {
  ensureConfig();

  const profilePath =
    process.env.USERPROFILE +
    "\\Documents\\WindowsPowerShell\\Microsoft.PowerShell_profile.ps1";

  const injectedCode = `
# ===== FaaH Global Notifier =====
$global:FaahConfigPath = "$env:USERPROFILE\\.faah\\config.json"

function prompt {
    if (Test-Path $global:FaahConfigPath) {
        $config = Get-Content $global:FaahConfigPath | ConvertFrom-Json
        if ($config.enabled -and $LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne $null) {
            $soundPath = "${soundsDir.replace(/\\/g, "\\\\")}\\$($config.sound)"
            Add-Type -AssemblyName presentationCore
            $player = New-Object System.Windows.Media.MediaPlayer
            $player.Open([uri]$soundPath)
            Start-Sleep -Milliseconds 200
            $player.Play()
            Start-Sleep -Seconds 3
        }
    }
    return "PS $($executionContext.SessionState.Path.CurrentLocation)> "
}

function faah-on  { 
    $config = Get-Content $global:FaahConfigPath | ConvertFrom-Json
    $config.enabled = $true
    $config | ConvertTo-Json | Set-Content $global:FaahConfigPath
    Write-Host "Faah Enabled"
}

function faah-off { 
    $config = Get-Content $global:FaahConfigPath | ConvertFrom-Json
    $config.enabled = $false
    $config | ConvertTo-Json | Set-Content $global:FaahConfigPath
    Write-Host "Faah Disabled"
}
# ===== END FaaH =====
`;

  fs.appendFileSync(profilePath, injectedCode);
  console.log("Faah installed. Restart your terminal.");
}

function listSounds() {
  const sounds = fs.readdirSync(soundsDir);
  console.log("Available sounds:");
  sounds.forEach(s => console.log(" -", s));
}

function setSound(soundName) {
  ensureConfig();

  const available = fs.readdirSync(soundsDir);

  if (!available.includes(soundName)) {
    console.log("Sound not found.");
    listSounds();
    return;
  }

  const config = JSON.parse(fs.readFileSync(configPath));
  config.sound = soundName;
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

  console.log("Sound changed to:", soundName);
}

if (command === "install") {
  install();
}
else if (command === "list") {
  listSounds();
}
else if (command === "set") {
  setSound(argument);
}
else {
  console.log("Usage:");
  console.log("  faah-global install");
  console.log("  faah-global list");
  console.log("  faah-global set <filename>");
}
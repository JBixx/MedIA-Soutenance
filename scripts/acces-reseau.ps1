<#
.SYNOPSIS
  Rend MedIA Care accessible depuis les autres appareils du réseau local (téléphone, tablette, autre PC).

.DESCRIPTION
  - Affiche les adresses à ouvrir depuis un autre appareil.
  - Passe la connexion réseau active en profil « Privé » (Windows bloque les connexions entrantes en « Public »).
  - Ouvre uniquement les ports de l'application (3001 médecin, 3002 hôpital, 8000 API) sur le profil Privé.
  - Rappelle le réglage à faire dans Kaspersky, dont le pare-feu remplace celui de Windows.

  À exécuter une seule fois, dans un PowerShell lancé « en tant qu'administrateur » :
      powershell -ExecutionPolicy Bypass -File .\scripts\acces-reseau.ps1
  Pour annuler :
      powershell -ExecutionPolicy Bypass -File .\scripts\acces-reseau.ps1 -Remove
#>
param([switch]$Remove)

$ErrorActionPreference = 'Stop'
$RuleName = 'MedIA Care (développement local)'
$Ports = @(3001, 3002, 8000)

$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole(
  [Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  Write-Host 'Relancez ce script dans un PowerShell ouvert « en tant qu''administrateur ».' -ForegroundColor Yellow
  exit 1
}

if ($Remove) {
  Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule
  Write-Host 'Règle de pare-feu MedIA Care supprimée.' -ForegroundColor Green
  exit 0
}

$active = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } | Select-Object -First 1
if (-not $active) {
  Write-Host 'Aucune connexion réseau active détectée.' -ForegroundColor Red
  exit 1
}

$profile = Get-NetConnectionProfile -InterfaceIndex $active.InterfaceIndex
if ($profile.NetworkCategory -ne 'Private') {
  Set-NetConnectionProfile -InterfaceIndex $active.InterfaceIndex -NetworkCategory Private
  Write-Host "Réseau « $($profile.Name) » passé en profil Privé." -ForegroundColor Green
}

Get-NetFirewallRule -DisplayName $RuleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule
New-NetFirewallRule -DisplayName $RuleName -Direction Inbound -Action Allow -Protocol TCP `
  -LocalPort $Ports -Profile Private | Out-Null
Write-Host "Ports $($Ports -join ', ') ouverts sur le réseau privé (pare-feu Windows)." -ForegroundColor Green

$ip = $active.IPv4Address.IPAddress
Write-Host ''
Write-Host 'Depuis un autre appareil connecté au même Wi-Fi, ouvrez :' -ForegroundColor Cyan
Write-Host "  Espace médecin  : http://${ip}:3001"
Write-Host "  Espace hôpital  : http://${ip}:3002"
Write-Host ''
Write-Host 'Caméra et micro : les navigateurs exigent HTTPS hors de ce PC.' -ForegroundColor Cyan
Write-Host '  Mettez VITE_DEV_HTTPS=true dans apps/doctor-web/.env et .env.hospital, relancez, puis ouvrez https://...'
Write-Host ''

$kaspersky = Get-CimInstance -Namespace root/SecurityCenter2 -ClassName FirewallProduct -ErrorAction SilentlyContinue |
  Where-Object { $_.displayName -match 'Kaspersky' }
if ($kaspersky) {
  Write-Host 'Kaspersky est votre pare-feu actif : les règles Windows ci-dessus ne suffisent pas.' -ForegroundColor Yellow
  Write-Host '  Kaspersky > Paramètres > Sécurité > Pare-feu > Réseaux :'
  Write-Host "  passez le réseau « $($profile.Name) » de « Réseau public » à « Réseau local » (ou « Réseau de confiance »)."
  Write-Host '  Ou ajoutez une règle de paquets autorisant en entrée TCP 3001, 3002 et 8000.'
}

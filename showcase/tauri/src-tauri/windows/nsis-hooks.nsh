; BuddyOS NSIS Installer Hooks
; Safely registers/unregisters $INSTDIR\bin on HKCU\Environment\Path without
; admin privileges, without 1024-char truncation, and without touching any
; unrelated PATH entries. Keeping buddyos.cmd in $INSTDIR\bin ensures `buddyos`
; resolves to buddyos.cmd instead of the GUI buddyos.exe.

!macro NSIS_HOOK_POSTINSTALL
  System::Call 'Kernel32::SetEnvironmentVariable(t "BUDDYOS_INSTDIR", t "$INSTDIR\bin")'
  nsExec::ExecToStack 'powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$$d = [Environment]::GetEnvironmentVariable(\"BUDDYOS_INSTDIR\").TrimEnd(\"\\\"); if ($$d) { $$cur = [Environment]::GetEnvironmentVariable(\"Path\", \"User\"); $$parts = @(); if ($$cur) { $$parts = $$cur -split \";\" | Where-Object { $$_ -ne \"\" } }; $$has = $$false; foreach ($$p in $$parts) { if ($$p.TrimEnd(\"\\\") -ieq $$d) { $$has = $$true; break } }; if (-not $$has) { $$new = (@($$parts) + $$d) -join \";\"; [Environment]::SetEnvironmentVariable(\"Path\", $$new, \"User\"); if (-not (Test-Path \"HKCU:\\Software\\BuddyOS\")) { New-Item -Path \"HKCU:\\Software\\BuddyOS\" -Force | Out-Null }; Set-ItemProperty -Path \"HKCU:\\Software\\BuddyOS\" -Name \"PathAdded\" -Value $$d } }"'
  Pop $0
  Pop $1
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  System::Call 'Kernel32::SetEnvironmentVariable(t "BUDDYOS_INSTDIR", t "$INSTDIR\bin")'
  nsExec::ExecToStack 'powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$$d = [Environment]::GetEnvironmentVariable(\"BUDDYOS_INSTDIR\").TrimEnd(\"\\\"); $$added = (Get-ItemProperty -Path \"HKCU:\\Software\\BuddyOS\" -Name \"PathAdded\" -ErrorAction SilentlyContinue).PathAdded; if ($$added -and $$d -and ($$added.TrimEnd(\"\\\") -ieq $$d)) { $$cur = [Environment]::GetEnvironmentVariable(\"Path\", \"User\"); if ($$cur) { $$parts = $$cur -split \";\" | Where-Object { $$_ -ne \"\" -and $$_.TrimEnd(\"\\\") -ine $$d }; [Environment]::SetEnvironmentVariable(\"Path\", ($$parts -join \";\"), \"User\") }; Remove-ItemProperty -Path \"HKCU:\\Software\\BuddyOS\" -Name \"PathAdded\" -ErrorAction SilentlyContinue }"'
  Pop $0
  Pop $1
!macroend

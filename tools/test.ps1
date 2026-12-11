$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

Get-ChildItem public -Filter *.js | ForEach-Object {
  node --check $_.FullName
  if ($LASTEXITCODE) { throw "Erro de sintaxe em $($_.Name)" }
}
python -m py_compile server.py
node tests/audit.mjs
if ($LASTEXITCODE) { throw 'Auditoria da interface falhou.' }
node --test tests/edital.test.mjs
if ($LASTEXITCODE) { throw 'Testes do extrator de edital falharam.' }

Push-Location Windows
try {
  node --check main.cjs; node --check preload.cjs; node --check storage.cjs
  npm test
  if ($LASTEXITCODE) { throw 'Testes do app Windows falharam.' }
} finally { Pop-Location }

if (Test-Path Android/node_modules) {
  Push-Location Android
  try { npm run sync } finally { Pop-Location }
} else {
  Write-Host 'Android: dependências não instaladas, sincronização ignorada.' -ForegroundColor Yellow
}
Write-Host 'StudyOS: verificações concluídas.' -ForegroundColor Green

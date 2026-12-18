$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
Write-Host "==> [陶仙居 · 门店海报与小红书图文工坊] 检查 Node.js..."
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "未检测到 Node.js，请先安装 Node.js 20+。"
}
if (Test-Path .env) {
  Get-Content .env | ForEach-Object {
    if ($_ -match "^\s*([^#][^=]+)=(.*)$") {
      [Environment]::SetEnvironmentVariable($matches[1].Trim(), $matches[2].Trim(), "Process")
    }
  }
}
if (-not (Test-Path node_modules)) {
  npm install --no-audit --no-fund
}
npm run build
if (-not $env:PORT) { $env:PORT = "3052" }
if (-not $env:HOST) { $env:HOST = "127.0.0.1" }
Write-Host "==> 服务地址：http://$($env:HOST):$($env:PORT)"
node service/server.mjs

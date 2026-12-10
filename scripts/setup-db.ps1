<#
.SYNOPSIS
    Cria o banco de dados e usuário do Lanterna no MySQL.
    Use este script se não quiser rodar os comandos SQL manualmente.

.DESCRIPTION
    Conecta no MySQL como root e executa:
    - CREATE DATABASE lanterna
    - CREATE USER 'lanterna'@'localhost'
    - GRANT ALL PRIVILEGES

.PARAMETER RootPassword
    Senha do root do MySQL (padrão: vazio, tenta sem senha).

.PARAMETER DbPassword
    Senha do usuário 'lanterna' (padrão: gera aleatória se não informar).

.EXAMPLE
    .\scripts\setup-db.ps1
    # Tenta conectar como root sem senha, gera senha aleatória para o usuário lanterna

.EXAMPLE
    .\scripts\setup-db.ps1 -RootPassword "minha_senha_root" -DbPassword "minha_senha_lanterna"
#>

param(
    [string]$RootPassword = "",
    [string]$DbPassword = ""
)

$ErrorActionPreference = "Stop"

# Gera senha aleatória se não informada
if (-not $DbPassword) {
    $DbPassword = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 16 | ForEach-Object { [char]$_ })
    Write-Host "Senha gerada para o usuário 'lanterna': $DbPassword" -ForegroundColor Yellow
    Write-Host "Salve esta senha e coloque no .env como DB_PASSWORD=$DbPassword" -ForegroundColor Yellow
}

# Tenta conectar no MySQL
$mysqlCmd = "mysql"
if (-not (Get-Command $mysqlCmd -ErrorAction SilentlyContinue)) {
    # Tenta caminhos comuns no Windows
    $possiblePaths = @(
        "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
        "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe",
        "C:\mysql\bin\mysql.exe"
    )
    foreach ($path in $possiblePaths) {
        if (Test-Path $path) {
            $mysqlCmd = $path
            break
        }
    }
}

$rootAuth = if ($RootPassword) { "-p$RootPassword" } else { "" }

$sql = @"
CREATE DATABASE IF NOT EXISTS lanterna CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS 'lanterna'@'localhost' IDENTIFIED BY '$DbPassword';
GRANT ALL PRIVILEGES ON lanterna.* TO 'lanterna'@'localhost';
FLUSH PRIVILEGES;
"@

Write-Host "Criando banco e usuário no MySQL..." -ForegroundColor Cyan

try {
    $sql | & $mysqlCmd -u root $rootAuth -h localhost
    Write-Host "✅ Banco 'lanterna' e usuário 'lanterna' criados com sucesso!" -ForegroundColor Green
    Write-Host "   DB_PASSWORD=$DbPassword" -ForegroundColor Cyan
}
catch {
    Write-Error "❌ Falha ao criar banco. Verifique:"
    Write-Error "   1. MySQL está rodando? (serviço 'MySQL80' ou 'mysql')"
    Write-Error "   2. Senha do root está correta? (use -RootPassword 'sua_senha')"
    Write-Error "   3. mysql.exe está no PATH ou em C:\Program Files\MySQL\MySQL Server X.X\bin\"
    exit 1
}
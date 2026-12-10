#!/usr/bin/env bash
# Cria o banco de dados e usuário do Lanterna no MySQL.
# Use este script se não quiser rodar os comandos SQL manualmente.
#
# Uso:
#   ./scripts/setup-db.sh                    # Tenta root sem senha, gera senha aleatória
#   ./scripts/setup-db.sh -r "senha_root"    # Com senha do root
#   ./scripts/setup-db.sh -d "minha_senha"   # Define senha do usuário lanterna

set -euo pipefail

ROOT_PASSWORD=""
DB_PASSWORD=""

while [[ $# -gt 0 ]]; do
    case $1 in
        -r|--root-password) ROOT_PASSWORD="$2"; shift 2 ;;
        -d|--db-password)   DB_PASSWORD="$2"; shift 2 ;;
        *) echo "Uso: $0 [-r senha_root] [-d senha_lanterna]"; exit 1 ;;
    esac
done

# Gera senha aleatória se não informada
if [[ -z "$DB_PASSWORD" ]]; then
    DB_PASSWORD=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-16)
    echo "⚠️  Senha gerada para o usuário 'lanterna': $DB_PASSWORD"
    echo "   Salve esta senha e coloque no .env como DB_PASSWORD=$DB_PASSWORD"
fi

# Verifica se mysql está disponível
if ! command -v mysql &> /dev/null; then
    echo "❌ 'mysql' não encontrado no PATH. Instale o cliente MySQL:"
    echo "   Ubuntu/Debian: sudo apt install mysql-client"
    echo "   Mac: brew install mysql-client"
    exit 1
fi

ROOT_AUTH=()
if [[ -n "$ROOT_PASSWORD" ]]; then
    ROOT_AUTH=(-p"$ROOT_PASSWORD")
fi

SQL="
CREATE DATABASE IF NOT EXISTS lanterna CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER IF NOT EXISTS 'lanterna'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
GRANT ALL PRIVILEGES ON lanterna.* TO 'lanterna'@'localhost';
FLUSH PRIVILEGES;
"

echo "🔧 Criando banco e usuário no MySQL..."

if echo "$SQL" | mysql -u root "${ROOT_AUTH[@]}" -h localhost; then
    echo "✅ Banco 'lanterna' e usuário 'lanterna' criados com sucesso!"
    echo "   DB_PASSWORD=$DB_PASSWORD"
else
    echo "❌ Falha ao criar banco. Verifique:"
    echo "   1. MySQL está rodando? (systemctl status mysql / brew services list)"
    echo "   2. Senha do root está correta? (use -r 'sua_senha')"
    echo "   3. Usuário root tem permissão para criar bancos/usuários"
    exit 1
fi
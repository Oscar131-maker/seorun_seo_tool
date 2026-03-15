"""
╔══════════════════════════════════════════════════════════════════╗
║         CONFIGURACIÓN DEL BACKEND — Semrush Clone               ║
╚══════════════════════════════════════════════════════════════════╝

Ejecuta este script para configurar tu base de datos y credenciales.

Uso:
    python setup.py

Te pedirá:
  1. La URL de conexión a PostgreSQL
  2. Las credenciales de DataForSEO (opcional, ya están por defecto)
"""

import os
import sys
import re

ENV_FILE = os.path.join(os.path.dirname(__file__), ".env")

BANNER = r"""
  ╔══════════════════════════════════════════════════════════════╗
  ║                                                              ║
  ║     🚀  SEMRUSH CLONE — Configuración del Backend  🚀       ║
  ║                                                              ║
  ╚══════════════════════════════════════════════════════════════╝
"""

HELP_TEXT = """
  📌 FORMATOS VÁLIDOS para la URL de PostgreSQL:
  ─────────────────────────────────────────────────────────────
  
  ▸ Local (sin contraseña):
    postgresql+asyncpg://postgres@localhost:5432/semrush_clone

  ▸ Local (con contraseña):
    postgresql+asyncpg://postgres:TU_PASSWORD@localhost:5432/semrush_clone

  ▸ Remoto (Railway, Supabase, Neon, etc.):
    postgresql+asyncpg://usuario:password@host:puerto/nombre_db

  ▸ Ejemplos reales:
    postgresql+asyncpg://postgres:miClave123@localhost:5432/semrush_clone
    postgresql+asyncpg://user:pass@db.railway.app:5432/railway
    postgresql+asyncpg://user:pass@db.neon.tech:5432/neondb

  💡 NOTA: Se requiere el driver "asyncpg", asegúrate de que
     la URL empiece con: postgresql+asyncpg://
  ─────────────────────────────────────────────────────────────
"""


def load_current_env() -> dict:
    """Load current .env values."""
    values = {}
    if os.path.exists(ENV_FILE):
        with open(ENV_FILE, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, _, val = line.partition("=")
                    values[key.strip()] = val.strip()
    return values


def save_env(values: dict):
    """Write values to .env file."""
    lines = [
        "# ═══════════════════════════════════════════════════════════",
        "# Semrush Clone — Backend Configuration",
        "# Generado automáticamente por setup.py",
        "# ═══════════════════════════════════════════════════════════",
        "",
        "# DataForSEO credentials",
        f"DATAFORSEO_EMAIL={values.get('DATAFORSEO_EMAIL', '')}",
        f"DATAFORSEO_PASSWORD={values.get('DATAFORSEO_PASSWORD', '')}",
        "",
        "# PostgreSQL (driver asyncpg)",
        f"DATABASE_URL={values.get('DATABASE_URL', '')}",
        "",
        "# CORS origins (separados por coma)",
        f"CORS_ORIGINS={values.get('CORS_ORIGINS', 'http://localhost:5173,http://localhost:3000')}",
        "",
    ]
    with open(ENV_FILE, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))


def validate_db_url(url: str) -> tuple[bool, str]:
    """Validate the database URL format."""
    if not url:
        return False, "La URL no puede estar vacía."
    
    # Check for asyncpg driver
    if not url.startswith("postgresql+asyncpg://"):
        if url.startswith("postgresql://"):
            return False, (
                "⚠️  Falta el driver asyncpg.\n"
                "     Cambia 'postgresql://' por 'postgresql+asyncpg://'\n"
                f"     → postgresql+asyncpg://{url[len('postgresql://'):]}"
            )
        if url.startswith("postgres://"):
            return False, (
                "⚠️  Falta el driver asyncpg.\n"
                "     Cambia 'postgres://' por 'postgresql+asyncpg://'\n"
                f"     → postgresql+asyncpg://{url[len('postgres://'):]}"
            )
        return False, "La URL debe empezar con 'postgresql+asyncpg://'"
    
    # Basic structure check
    pattern = r"postgresql\+asyncpg://[^@]+@[^/]+/.+"
    if not re.match(pattern, url):
        return False, (
            "La URL no tiene el formato correcto.\n"
            "     Formato: postgresql+asyncpg://usuario:password@host:puerto/nombre_db"
        )
    
    return True, "✅ URL válida"


def main():
    print(BANNER)
    
    current = load_current_env()
    
    # ── 1. DATABASE URL ──────────────────────────────────────────────
    print("  📦 PASO 1: Configurar la base de datos PostgreSQL")
    print("  " + "─" * 56)
    
    current_db = current.get("DATABASE_URL", "")
    if current_db and current_db != "postgresql+asyncpg://postgres:postgres@localhost:5432/semrush_clone":
        print(f"\n  URL actual: {current_db}")
        keep = input("\n  ¿Mantener la URL actual? (s/n) [s]: ").strip().lower()
        if keep in ("", "s", "si", "sí", "y", "yes"):
            db_url = current_db
            print("  ✅ Manteniendo URL actual.\n")
        else:
            print(HELP_TEXT)
            db_url = input("  🔗 Pega tu URL de PostgreSQL aquí:\n  → ").strip()
    else:
        print(HELP_TEXT)
        db_url = input("  🔗 Pega tu URL de PostgreSQL aquí:\n  → ").strip()
    
    # Auto-fix common URL issues
    if db_url:
        # Fix postgres:// → postgresql+asyncpg://
        if db_url.startswith("postgres://"):
            db_url = "postgresql+asyncpg://" + db_url[len("postgres://"):]
            print(f"  🔧 URL corregida automáticamente: {db_url}")
        elif db_url.startswith("postgresql://") and "+asyncpg" not in db_url:
            db_url = "postgresql+asyncpg://" + db_url[len("postgresql://"):]
            print(f"  🔧 URL corregida automáticamente: {db_url}")
    
    # Validate
    is_valid, msg = validate_db_url(db_url)
    if not is_valid:
        print(f"\n  ❌ {msg}")
        print("\n  Puedes corregir esto editando el archivo .env manualmente.")
        db_url = db_url or current_db  # keep whatever we have
    else:
        print(f"\n  {msg}")
    
    current["DATABASE_URL"] = db_url
    
    # ── 2. DATAFORSEO CREDENTIALS ────────────────────────────────────
    print("\n\n  🔑 PASO 2: Credenciales de DataForSEO")
    print("  " + "─" * 56)
    
    current_email = current.get("DATAFORSEO_EMAIL", "")
    current_pass = current.get("DATAFORSEO_PASSWORD", "")
    
    if current_email:
        print(f"\n  Email actual: {current_email}")
        print(f"  Password actual: {'*' * len(current_pass) if current_pass else '(vacío)'}")
        keep = input("\n  ¿Mantener credenciales actuales? (s/n) [s]: ").strip().lower()
        if keep in ("", "s", "si", "sí", "y", "yes"):
            print("  ✅ Credenciales mantenidas.\n")
        else:
            email = input("  Email de DataForSEO: ").strip()
            password = input("  Password de DataForSEO: ").strip()
            if email:
                current["DATAFORSEO_EMAIL"] = email
            if password:
                current["DATAFORSEO_PASSWORD"] = password
    else:
        email = input("  Email de DataForSEO (Enter para omitir): ").strip()
        password = input("  Password de DataForSEO (Enter para omitir): ").strip()
        if email:
            current["DATAFORSEO_EMAIL"] = email
        if password:
            current["DATAFORSEO_PASSWORD"] = password
    
    # ── 3. CORS ──────────────────────────────────────────────────────
    if "CORS_ORIGINS" not in current:
        current["CORS_ORIGINS"] = "http://localhost:5173,http://localhost:3000"
    
    # ── SAVE ─────────────────────────────────────────────────────────
    save_env(current)
    
    print("\n  " + "═" * 56)
    print("  ✅ ¡Configuración guardada en .env!")
    print("  " + "═" * 56)
    print(f"""
  📄 Archivo: {ENV_FILE}
  
  Para iniciar el servidor:
    cd backend
    venv\\Scripts\\activate        (Windows)
    source venv/bin/activate     (Mac/Linux)
    uvicorn app.main:app --reload --port 8000

  Para verificar la conexión:
    http://localhost:8000/api/health

  📝 También puedes editar .env directamente en cualquier momento.
""")


if __name__ == "__main__":
    main()

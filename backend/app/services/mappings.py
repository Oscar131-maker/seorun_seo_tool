"""
Country / language code mappings for DataForSEO.
Direct port from the JavaScript script.
"""

# ─── ISO country code → flag emoji ──────────────────────────────────────────
COUNTRY_FLAGS: dict[str, str] = {
    "AR": "🇦🇷", "BO": "🇧🇴", "CL": "🇨🇱", "CO": "🇨🇴", "CR": "🇨🇷",
    "CU": "🇨🇺", "DO": "🇩🇴", "EC": "🇪🇨", "SV": "🇸🇻", "GQ": "🇬🇶",
    "GT": "🇬🇹", "HN": "🇭🇳", "MX": "🇲🇽", "NI": "🇳🇮", "PA": "🇵🇦",
    "PY": "🇵🇾", "PE": "🇵🇪", "PR": "🇵🇷", "ES": "🇪🇸", "UY": "🇺🇾",
    "VE": "🇻🇪", "US": "🇺🇸", "GB": "🇬🇧", "CA": "🇨🇦", "AU": "🇦🇺",
    "IN": "🇮🇳", "NZ": "🇳🇿", "IE": "🇮🇪", "ZA": "🇿🇦", "SG": "🇸🇬",
    "PH": "🇵🇭", "NG": "🇳🇬", "KE": "🇰🇪", "GH": "🇬🇭", "PK": "🇵🇰",
    "JM": "🇯🇲", "TT": "🇹🇹", "MY": "🇲🇾", "HK": "🇭🇰",
    "FR": "🇫🇷", "BE": "🇧🇪", "CH": "🇨🇭", "LU": "🇱🇺", "SN": "🇸🇳",
    "CI": "🇨🇮", "CM": "🇨🇲", "MG": "🇲🇬", "ML": "🇲🇱", "HT": "🇭🇹",
    "CD": "🇨🇩", "BF": "🇧🇫", "NE": "🇳🇪", "TG": "🇹🇬", "BJ": "🇧🇯",
    "GN": "🇬🇳", "IT": "🇮🇹", "SM": "🇸🇲", "VA": "🇻🇦", "MT": "🇲🇹",
    "BR": "🇧🇷", "PT": "🇵🇹", "AO": "🇦🇴", "MZ": "🇲🇿", "CV": "🇨🇻",
    "GW": "🇬🇼", "ST": "🇸🇹", "TL": "🇹🇱",
}

# ─── ISO code → country name (in Spanish) ──────────────────────────────────
ISO_TO_COUNTRY_NAME: dict[str, str] = {
    "AR": "Argentina", "BO": "Bolivia", "CL": "Chile", "CO": "Colombia",
    "CR": "Costa Rica", "CU": "Cuba", "DO": "Rep. Dominicana", "EC": "Ecuador",
    "SV": "El Salvador", "GQ": "Guinea Ecuatorial", "GT": "Guatemala",
    "HN": "Honduras", "MX": "México", "NI": "Nicaragua", "PA": "Panamá",
    "PY": "Paraguay", "PE": "Perú", "PR": "Puerto Rico", "ES": "España",
    "UY": "Uruguay", "VE": "Venezuela",
    "US": "Estados Unidos", "GB": "Reino Unido", "CA": "Canadá",
    "AU": "Australia", "IN": "India", "NZ": "Nueva Zelanda", "IE": "Irlanda",
    "ZA": "Sudáfrica", "SG": "Singapur", "PH": "Filipinas", "NG": "Nigeria",
    "KE": "Kenia", "GH": "Ghana", "PK": "Pakistán", "JM": "Jamaica",
    "TT": "Trinidad y Tobago", "MY": "Malasia", "HK": "Hong Kong",
    "FR": "Francia", "BE": "Bélgica", "CH": "Suiza", "LU": "Luxemburgo",
    "SN": "Senegal", "CI": "Costa de Marfil", "CM": "Camerún",
    "MG": "Madagascar", "ML": "Malí", "HT": "Haití",
    "CD": "R.D. del Congo", "BF": "Burkina Faso", "NE": "Níger",
    "TG": "Togo", "BJ": "Benín", "GN": "Guinea",
    "IT": "Italia", "SM": "San Marino", "VA": "Vaticano", "MT": "Malta",
    "BR": "Brasil", "PT": "Portugal", "AO": "Angola", "MZ": "Mozambique",
    "CV": "Cabo Verde", "GW": "Guinea-Bisáu", "ST": "Santo Tomé", "TL": "Timor Oriental",
}

# ─── language → countries where the language is spoken with location_codes ──
LANGUAGE_COUNTRY_CODES: dict[str, dict[str, int]] = {
    "es": {
        "AR": 2032, "BO": 2068, "CL": 2152, "CO": 2170, "CR": 2188,
        "CU": 2192, "DO": 2214, "EC": 2218, "SV": 2222, "GQ": 2226,
        "GT": 2320, "HN": 2340, "MX": 2484, "NI": 2558, "PA": 2591,
        "PY": 2600, "PE": 2604, "PR": 2630, "ES": 2724, "UY": 2858,
        "VE": 2862,
    },
    "en": {
        "US": 2840, "GB": 2826, "CA": 2124, "AU": 2036, "IN": 2356,
        "NZ": 2554, "IE": 2372, "ZA": 2710, "SG": 2702, "PH": 2608,
        "NG": 2566, "KE": 2404, "GH": 2288, "PK": 2586, "JM": 2388,
        "TT": 2780, "MY": 2458, "HK": 2344,
    },
    "fr": {
        "FR": 2250, "BE": 2056, "CA": 2124, "CH": 2756, "LU": 2442,
        "SN": 2686, "CI": 2384, "CM": 2120, "MG": 2450, "ML": 2466,
        "HT": 2332, "CD": 2180, "BF": 2854, "NE": 2562, "TG": 2768,
        "BJ": 2204, "GN": 2324,
    },
    "it": {
        "IT": 2380, "CH": 2756, "SM": 2674, "VA": 2336, "MT": 2470,
    },
    "pt": {
        "BR": 2076, "PT": 2620, "AO": 2024, "MZ": 2508, "CV": 2132,
        "GW": 2624, "ST": 2678, "TL": 2626,
    },
}

# ─── Nombre del país (en español) → location_code ──────────────────────────
PAIS_TO_LOCATION_CODE: dict[str, int] = {
    # Español
    "España": 2724, "México": 2484, "Argentina": 2032, "Colombia": 2170,
    "Chile": 2152, "Perú": 2604, "Ecuador": 2218, "Venezuela": 2862,
    "Guatemala": 2320, "Cuba": 2192, "Bolivia": 2068, "Honduras": 2340,
    "Paraguay": 2600, "El Salvador": 2222, "Nicaragua": 2558,
    "Costa Rica": 2188, "Panamá": 2591, "Uruguay": 2858,
    "Puerto Rico": 2630, "República Dominicana": 2214, "Guinea Ecuatorial": 2226,
    # Inglés
    "Estados Unidos": 2840, "Reino Unido": 2826, "Canadá": 2124,
    "Australia": 2036, "India": 2356, "Nueva Zelanda": 2554,
    "Irlanda": 2372, "Sudáfrica": 2710, "Singapur": 2702,
    "Filipinas": 2608, "Nigeria": 2566, "Kenia": 2404,
    "Ghana": 2288, "Pakistán": 2586, "Jamaica": 2388,
    "Trinidad y Tobago": 2780, "Malasia": 2458, "Hong Kong": 2344,
    # Francés
    "Francia": 2250, "Bélgica": 2056, "Suiza": 2756,
    "Luxemburgo": 2442, "Senegal": 2686, "Costa de Marfil": 2384,
    "Camerún": 2120, "Madagascar": 2450, "Malí": 2466,
    "Haití": 2332, "República Democrática del Congo": 2180,
    "Burkina Faso": 2854, "Níger": 2562, "Togo": 2768,
    "Benín": 2204, "Guinea": 2324,
    # Italiano
    "Italia": 2380, "San Marino": 2674, "Ciudad del Vaticano": 2336, "Malta": 2470,
    # Portugués
    "Brasil": 2076, "Portugal": 2620, "Angola": 2024,
    "Mozambique": 2508, "Cabo Verde": 2132, "Guinea-Bisáu": 2624,
    "Santo Tomé y Príncipe": 2678, "Timor Oriental": 2626,
}

# ─── Nombre del idioma (en español) → language_code ────────────────────────
IDIOMA_TO_LANGUAGE_CODE: dict[str, str] = {
    "Español": "es",
    "Inglés": "en",
    "Francés": "fr",
    "Italiano": "it",
    "Portugués": "pt",
}

# ─── Reverse: location_code → ISO code ─────────────────────────────────────
LOCATION_CODE_TO_ISO: dict[int, str] = {}
for _lang_countries in LANGUAGE_COUNTRY_CODES.values():
    for _iso, _loc in _lang_countries.items():
        LOCATION_CODE_TO_ISO[_loc] = _iso

# Also from PAIS_TO_LOCATION_CODE
LOCATION_CODE_TO_PAIS: dict[int, str] = {v: k for k, v in PAIS_TO_LOCATION_CODE.items()}


# ═══════════════════════════════════════════════════════════════════════════
# COMPETITIVE ANALYSIS MAPPINGS (DataForSEO uses English location_name)
# ═══════════════════════════════════════════════════════════════════════════

# Spanish country name → DataForSEO location_name (English)
PAIS_TO_DATAFORSEO_LOCATION: dict[str, str] = {
    "México": "Mexico", "España": "Spain", "Argentina": "Argentina",
    "Colombia": "Colombia", "Chile": "Chile", "Perú": "Peru",
    "Ecuador": "Ecuador", "Venezuela": "Venezuela", "Guatemala": "Guatemala",
    "Cuba": "Cuba", "Bolivia": "Bolivia", "Honduras": "Honduras",
    "Paraguay": "Paraguay", "El Salvador": "El Salvador", "Nicaragua": "Nicaragua",
    "Costa Rica": "Costa Rica", "Panamá": "Panama", "Uruguay": "Uruguay",
    "Puerto Rico": "Puerto Rico", "República Dominicana": "Dominican Republic",
    "Guinea Ecuatorial": "Equatorial Guinea",
    "Estados Unidos": "United States", "Reino Unido": "United Kingdom",
    "Canadá": "Canada", "Australia": "Australia", "India": "India",
    "Nueva Zelanda": "New Zealand", "Irlanda": "Ireland",
    "Sudáfrica": "South Africa", "Singapur": "Singapore",
    "Filipinas": "Philippines", "Nigeria": "Nigeria", "Kenia": "Kenya",
    "Ghana": "Ghana", "Pakistán": "Pakistan", "Jamaica": "Jamaica",
    "Trinidad y Tobago": "Trinidad and Tobago", "Malasia": "Malaysia",
    "Hong Kong": "Hong Kong",
    "Francia": "France", "Bélgica": "Belgium", "Suiza": "Switzerland",
    "Luxemburgo": "Luxembourg",
    "Italia": "Italy", "San Marino": "San Marino", "Malta": "Malta",
    "Brasil": "Brazil", "Portugal": "Portugal", "Angola": "Angola",
    "Mozambique": "Mozambique",
}

# Spanish country name → DataForSEO language_name (English)
PAIS_TO_DATAFORSEO_LANGUAGE: dict[str, str] = {
    # Spanish-speaking
    "México": "Spanish", "España": "Spanish", "Argentina": "Spanish",
    "Colombia": "Spanish", "Chile": "Spanish", "Perú": "Spanish",
    "Ecuador": "Spanish", "Venezuela": "Spanish", "Guatemala": "Spanish",
    "Cuba": "Spanish", "Bolivia": "Spanish", "Honduras": "Spanish",
    "Paraguay": "Spanish", "El Salvador": "Spanish", "Nicaragua": "Spanish",
    "Costa Rica": "Spanish", "Panamá": "Spanish", "Uruguay": "Spanish",
    "Puerto Rico": "Spanish", "República Dominicana": "Spanish",
    "Guinea Ecuatorial": "Spanish",
    # English-speaking
    "Estados Unidos": "English", "Reino Unido": "English",
    "Canadá": "English", "Australia": "English", "India": "English",
    "Nueva Zelanda": "English", "Irlanda": "English",
    "Sudáfrica": "English", "Singapur": "English",
    "Filipinas": "English", "Nigeria": "English", "Kenia": "English",
    "Ghana": "English", "Pakistán": "English", "Jamaica": "English",
    "Trinidad y Tobago": "English", "Malasia": "English", "Hong Kong": "English",
    # French-speaking
    "Francia": "French", "Bélgica": "French", "Suiza": "French",
    "Luxemburgo": "French",
    # Italian-speaking
    "Italia": "Italian", "San Marino": "Italian", "Malta": "Italian",
    # Portuguese-speaking
    "Brasil": "Portuguese", "Portugal": "Portuguese",
    "Angola": "Portuguese", "Mozambique": "Portuguese",
}


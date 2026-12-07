# Motivo de su visita?>>>

Videojuego 2D de inspección fronteriza ambientado en el Paso de Despeñaperros (Andalucía), inspirado en *Papers, Please* y desarrollado íntegramente en **HTML5, CSS3 y JavaScript Vanilla** siguiendo una arquitectura **Orientada a Objetos (POO)** sin motores ni librerías externas.

- **Jugar online (GitHub Pages):** [Pega aquí tu enlace de GitHub Pages, ej. https://tu-usuario.github.io/Motivo-de-su-visita/]

## Ambientación e historia
Tras el Tratado de Córdoba de 1984, **Andalucía** controla su frontera norte en el **Paso de Despeñaperros**. A partir del 1 de diciembre de 1986, eres el Inspector de Cabina n.º 4 del **Ministerio de Admisiones de Andalucía (MDA)**.

Durante **5 días progresivos**, deberás verificar pasaportes, DNI andaluces, permisos de entrada, permisos de trabajo, certificados de vacunación, pesos en báscula, estaturas y contrabando, mientras mantienes viva a tu familia (*Isabel, Lucas y la Abuela Rosa*) y decides entre obedecer al Ministerio o ayudar a la organización clandestina **Red Tartessos**.

Además incluye personajes propios como **Curro "El Guasa"**, **Lucio Mesa**, **Nerea Vázquez** y **Pepino Mesa ("La Pepino")**, junto a decisiones morales y múltiples finales.

## Controles y cómo jugar
1. Pulsa **¡SIGUIENTE!** (altavoz de la consola) para abrir la persiana y recibir al viajero.
2. Arrastra sus documentos por el escritorio y consulta el **Reglamento y Normativa** (`REGLAS`, `REGIONES`, `DOCS`).
3. Pulsa **INSPEC.** (o la tecla `Espacio`) y selecciona **dos datos contradictorios** (por ejemplo: fecha caducada + fecha del reloj o regla de vigencia, ciudad emisora + lista del manual, foto + persona en cabina, peso del DNI + báscula) para detectar discrepancias, **Interrogar**, **Escanear**, **Tomar Huellas** o **Detener**.
4. Despliega la barra de **SELLOS** a la derecha, sitúa la página de **VISADO** del pasaporte debajo y pulsa **APROBADO** o **DENEGADO**.
5. Arrastra los documentos de vuelta a la ventanilla (o pulsa **ENTREGAR**) para cerrar el trámite.

## Estructura del proyecto (POO)
```text
/
├── index.html                  # Estructura HTML5 de pantallas y cabina
├── README.md                   # Documentación y créditos
├── /data/
│   ├── rules.json              # Reglas, regiones, ciudades válidas y economía
│   ├── days.json               # Configuración de los 5 días y colas de viajeros
│   ├── characters.json         # Personajes de historia y pools procedurales
│   └── dialogues.json          # Guiones de interrogatorio, veredictos y guardia
├── /assets/
│   ├── /images/                # Sprites 2D (general, localización española y sprites editados)
│   └── /sounds/                # Efectos de sonido en .mp3 (click, paper, stamp, match, etc.)
├── /styles/                    # Hojas de estilo CSS3 (cabina, escritorio, pantallas)
└── /scripts/
    ├── app.js                  # Clase principal Game (coordinador general)
    ├── /types/                 # Clases modelo (Document, Rulebook, Traveler, Discrepancy, FamilyMember)
    └── /controllers/           # Controladores (Audio, Portrait, Desk, Inspection, Stamp, Day, Economy)
```

## Ejecución en local
Al cargar archivos JSON y módulos ES6 mediante `fetch()`, es necesario servir el proyecto desde un servidor HTTP local (por ejemplo, con la extensión **Live Server** de VS Code o Python):

```bash
python -m http.server 8080
```
Después abre `http://localhost:8080` en el navegador.

## Créditos de assets
- **Sprites 2D:** Basados en los recursos visuales de *Papers, Please* © 2013 Lucas Pope (extracción original de sprites por `puggsoy`, adaptados y editados manualmente para esta práctica educativa).
- **Efectos de sonido (`/assets/sounds/`):** Obtenidos de (https://sounds.spriters-resource.com/pc_computer/papersplease/asset/396178/?__cf_chl_tk=Ct47q4WHGRfpiUPX1ey-WE4BoDp4wTztd2Vyg7T9EFIAJxCvmgwL1G_t1vD_0Fd2b9IDSY8TrtuGtUC6Cx5rKehUTjnagS0XhhO-6AXICbIoWOx_OrAjtGk5gHU6PbqkcWS6IrsCt7mr735O3QiMxbwWCmPZgw)
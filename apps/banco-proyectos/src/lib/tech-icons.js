/* Icon of a hardware or software item of a project (T2 of odd/tasks/version-e-iconos.md, S4, S5, S7).
   The items are free text («Raspberry Pi 4 (4 GB)», «ESP32-CAM», «Python con OpenCV», «Relés de 4 canales»), so the icon
   comes from a keyword map: an official brand logo of Simple Icons (CC0) when the name mentions a brand, otherwise a
   generic lucide-react icon of its category, otherwise the generic icon of the table (hardware or software).

   Matching: the name is lowercased, its accents are dropped and every run of punctuation becomes one space («Node-RED»,
   «node red» and «NODE‑RED» are the same), then each keyword has to cover whole words («C» and «R» never match inside
   «Cron» or «React»). Brands win over categories («ESP32-CAM» is Espressif, not a camera). Among several brands the one
   named first wins («Grafana con InfluxDB» is Grafana), and at the same place the longer keyword («Android Studio» over
   «Android»). The map was built from the item names of the public git history of the bank; no project data lives here.

   Only brands that exist in simple-icons are used (the generator refuses any other name and tests/tech-icons.test.mjs
   checks each one): brands removed from Simple Icons (Java, C#, Twilio, MATLAB, AWS…) fall back to their category. The app
   bundles only the generated tech-icons-data.js (title, hex and path of these brands), in the chunk of the project pages;
   simple-icons itself is a build-time dev dependency. */
import * as ICONS from './tech-icons-data.js';
import {
    Activity, AppWindow, BatteryCharging, Box, BrainCircuit, Cable, Camera, CircuitBoard, Clock, Cloud, Code2, Cog, Cpu, Database,
    Gauge, Globe, HardDrive, Keyboard, Laptop, LayoutDashboard, Library, Lightbulb, MapPin, Mic, Monitor, Network, Printer, Radio, Server, ShieldCheck, Smartphone,
    ToggleRight, Volume2, Zap,
} from 'lucide-react';
import { TONES, WHITE, contrastRatio } from './palette.js';

/* A brand is named by its Simple Icons export (`siRaspberrypi`, slug `raspberrypi`): scripts/build-tech-icons.mjs reads
   these names from this file and writes their title, hex and path into tech-icons-data.js (npm run build:tech-icons).
   A keyword is a regular expression over the normalized name (lowercase a-z, 0-9 and single spaces); it must start and
   end on a word boundary. `only` limits a keyword to one table (a lone «C» is a language only in the software table). */
const brand = (name, keywords, only) => {
    const icon = ICONS[name];
    if (!icon) throw new Error(`${name} is not in tech-icons-data.js: run npm run build:tech-icons`);
    return { slug: name.slice(2).toLowerCase(), title: icon.title, path: icon.path, hex: `#${icon.hex}`, keywords, only };
};

export const BRANDS = [
    // Boards, chips and devices.
    brand('siRaspberrypi', 'raspberry(?: pi)?|raspbian|rpi[0-9]*'),
    brand('siEspressif', 'esp ?(?:32|8266|01)[a-z0-9]*|esp idf|esp now|espressif|nodemcu|wemos[a-z0-9]*'),
    brand('siArduino', 'arduino[a-z0-9]*'),
    brand('siNvidia', 'nvidia|jetson|geforce|[rg]tx ?[0-9]+|cuda|tensor ?rt'),
    brand('siStmicroelectronics', 'stm32[a-z0-9]*|stm ?cube[a-z0-9]*|stmicroelectronics'),
    brand('siIntel', 'intel|realsense'),
    brand('siAndroid', 'android'),
    brand('siAndroidstudio', 'android studio'),
    brand('siBluetooth', 'bluetooth|ble'),
    brand('siZigbee', 'zigbee'),
    brand('siMikrotik', 'mikrotik'),
    brand('siUbiquiti', 'ubiquiti|unifi'),
    brand('siTplink', 'tp ?link'),
    // Languages.
    brand('siPython', 'python[0-9]*'),
    brand('siMicropython', 'micropython'),
    brand('siCplusplus', 'cpp'),
    brand('siC', 'c', 'software'),
    brand('siR', 'r', 'software'),
    brand('siTypescript', 'typescript'),
    brand('siJavascript', 'javascript|ecmascript|js'),
    brand('siHtml5', 'html5?'),
    brand('siCss', 'css[0-9]?'),
    brand('siPhp', 'php[0-9]*'),
    brand('siKotlin', 'kotlin'),
    brand('siDart', 'dart'),
    brand('siGo', 'golang|go(?! kart)', 'software'),
    brand('siRust', 'rust', 'software'),
    brand('siRstudioide', 'rstudio(?: ide)?'),
    brand('siOctave', 'octave'),
    // IoT, data and dashboards.
    brand('siNodered', 'node ?red'),
    brand('siNodedotjs', 'node ?js'),
    brand('siMqtt', 'mqtts?'),
    brand('siEclipsemosquitto', 'mosquitto'),
    brand('siGrafana', 'grafana'),
    brand('siInfluxdb', 'influx(?: ?db)?'),
    brand('siTimescale', 'timescale(?: ?db)?'),
    brand('siPostgresql', 'postgres(?:ql)?|postgis'),
    brand('siSqlite', 'sqlite[0-9]*'),
    brand('siMariadb', 'mariadb'),
    brand('siMysql', 'mysql'),
    brand('siMongodb', 'mongo(?: ?db)?'),
    brand('siFirebase', 'firebase|firestore'),
    brand('siSupabase', 'supabase'),
    brand('siElasticsearch', 'elasticsearch|elastic'),
    brand('siPrometheus', 'prometheus'),
    brand('siApachekafka', 'kafka'),
    brand('siApachespark', 'spark|pyspark'),
    brand('siApacheairflow', 'airflow'),
    brand('siHomeassistant', 'home ?assistant'),
    brand('siEsphome', 'esphome'),
    brand('siTelegram', 'telegram'),
    // Machine learning, vision and science.
    brand('siTensorflow', 'tensorflow[a-z0-9]*|tf ?lite|lite ?rt'),
    brand('siPytorch', 'py ?torch|torchvision|libtorch'),
    brand('siOnnx', 'onnx[a-z0-9]*'),
    brand('siScikitlearn', 'scikit ?learn|sklearn'),
    brand('siEdgeimpulse', 'edge ?impulse'),
    brand('siOpencv', 'opencv[a-z0-9]*'),
    brand('siMediapipe', 'mediapipe'),
    brand('siDlib', 'dlib'),
    brand('siUltralytics', 'ultralytics'),
    brand('siYolo', 'yolo[a-z0-9]*'),
    brand('siHuggingface', 'hugging ?face'),
    brand('siLangchain', 'langchain'),
    brand('siOllama', 'ollama'),
    brand('siMlflow', 'mlflow'),
    brand('siNumpy', 'numpy'),
    brand('siScipy', 'scipy'),
    brand('siPandas', 'pandas'),
    brand('siPlotly', 'plotly'),
    brand('siJupyter', 'jupyter[a-z]*'),
    brand('siStreamlit', 'streamlit'),
    brand('siGradio', 'gradio'),
    brand('siImagej', 'imagej|fiji'),
    brand('siQgis', 'qgis'),
    brand('siFolium', 'folium'),
    brand('siLeaflet', 'leaflet'),
    brand('siMapbox', 'mapbox'),
    brand('siChartdotjs', 'chart ?js'),
    // Web, apps and devops.
    brand('siFastapi', 'fast ?api'),
    brand('siFlask', 'flask'),
    brand('siDjango', 'django'),
    brand('siSpring', 'spring(?: boot)?'),
    brand('siDotnet', 'asp net|dotnet'),
    brand('siReact', 'react(?: ?js| native)?'),
    brand('siVuedotjs', 'vue(?: ?js)?'),
    brand('siAngular', 'angular'),
    brand('siFlutter', 'flutter'),
    brand('siWebrtc', 'webrtc'),
    brand('siDocker', 'docker'),
    brand('siK3s', 'k3s'),
    brand('siProxmox', 'proxmox'),
    brand('siNginx', 'nginx'),
    brand('siKeycloak', 'keycloak'),
    brand('siGithubactions', 'github actions'),
    brand('siGithub', 'github'),
    brand('siGitlab', 'gitlab'),
    brand('siGit', 'git'),
    brand('siPostman', 'postman'),
    brand('siSwagger', 'swagger|openapi'),
    brand('siJest', 'jest'),
    brand('siLocust', 'locust'),
    brand('siLinux', 'linux'),
    brand('siUbuntu', 'ubuntu'),
    brand('siKalilinux', 'kali(?: linux)?'),
    // Security and networks.
    brand('siWireshark', 'wireshark|tshark'),
    brand('siSnort', 'snort'),
    brand('siOwasp', 'owasp'),
    brand('siBurpsuite', 'burp(?: ?suite)?'),
    brand('siOpenssl', 'openssl'),
    // Electronics, CAD, media and games.
    brand('siPlatformio', 'platform ?io'),
    brand('siKicad', 'kicad'),
    brand('siLtspice', 'ltspice'),
    brand('siFreecad', 'freecad'),
    brand('siTinkercad', 'tinkercad'),
    brand('siBlender', 'blender'),
    brand('siInkscape', 'inkscape'),
    brand('siKrita', 'krita'),
    brand('siAudacity', 'audacity'),
    brand('siFfmpeg', 'ffmpeg'),
    brand('siGstreamer', 'gstreamer'),
    brand('siGodotengine', 'godot'),
    brand('siUnity', 'unity[0-9]*'),
    brand('siUnrealengine', 'unreal(?: engine)?'),
    brand('siRos', 'ros(?: ?2)?'),
];

/* Categories of the items without a brand, per table. */
const GENERIC = {
    hardware: [
        ['sensor', Activity, 'sensor(?:es)?|dht[0-9]*|mpu ?[0-9]+|max ?30[0-9]+|hc ?sr ?[0-9]+|ds18b20|mlx ?[0-9]+|pms ?[0-9]+|mq ?[0-9]+|mh ?z[a-z0-9]*|bm[ep] ?[0-9]+|sht ?[0-9]+|acs ?[0-9]+|zmpt[a-z0-9]*|sct ?[0-9]+|bno ?[0-9]+|ina ?[0-9]+|hx ?711|ads ?1[0-9]+|ldr|pir|imu|acelerometro[s]?|accelerometer[s]?|giroscopio[s]?|gyroscope[s]?|pulsioximetro|oximetro|anemometro|pluviometro|termistor(?:es)?|termometro|thermometer|tensiometro|caudalimetro|encoder(?:es)?|electrodos?|celdas? de carga|load cells?|eeg|ecg|emg|openbci|muse[0-9]*|neurosky'],
        ['actuator', Cog, 'motor(?:es)?|servos?|servomotor(?:es)?|actuador(?:es)?|actuators?|bombas?|pumps?|valvulas?|electrovalvulas?|valves?|ventilador(?:es)?|fans?|solenoides?|solenoids?|stepper|vibrador(?:es)?|brazos? robotic[oa]s?|robots?'],
        ['relay', ToggleRight, 'reles?|relays?|relevador(?:es)?|contactor(?:es)?'],
        ['light', Lightbulb, 'leds?|iluminacion|tiras? led|lamparas?|neopixel[a-z0-9]*|ws2812[a-z0-9]*'],
        ['display', Monitor, 'display(?:s)?|pantallas?|monitor(?:es)?|screens?|lcd[a-z0-9]*|oled[a-z0-9]*|tft|e ?ink|e ?paper'],
        ['battery', BatteryCharging, 'baterias?|battery|batteries|lipo|li ion|18650|power ?bank|tp4056'],
        ['power', Zap, 'fuentes?(?: de alimentacion)?|power supply|reguladores?|regulator|panel(?:es)? solar(?:es)?|solar panel|cargador(?:es)?|charger|ups'],
        ['camera', Camera, 'camaras?|cameras?|cam|webcam'],
        ['microphone', Mic, 'microfonos?|microphones?|mic|inmp ?441|max ?4466|max ?9814'],
        ['audio', Volume2, 'altavoz|altavoces|parlantes?|bocinas?|speakers?|buzzer(?:s)?|zumbador(?:es)?|amplificador(?:es)?|audifonos?|auriculares?|headphones?|dfplayer[a-z0-9]*|sirenas?'],
        ['gps', MapPin, 'gps|gnss|neo ?[0-9]+m[a-z0-9]*|ublox|u blox'],
        ['wireless', Radio, 'lora(?:wan)?|gsm|gprs|lte|4g|nb ?iot|sim ?[0-9]{3,4}[a-z0-9]*|sigfox|xbee|nrf ?24[a-z0-9]*|rfid|nfc|rc522|pn532|antenas?|antennas?|wi ?fi|transceptor(?:es)?|transceivers?'],
        ['network', Network, 'switch(?:es)?|router(?:es|s)?|gateways?|ethernet|access point|punto de acceso'],
        ['storage', HardDrive, 'micro ?sd|sd|sd card|ssd|hdd|discos?|memorias?|almacenamiento|pendrive|eeprom'],
        ['computer', Laptop, 'computador(?:es)?|computadoras?|ordenador(?:es)?|portatil(?:es)?|laptops?|pc|mini ?pc|workstation|estacion de trabajo'],
        ['server', Server, 'servidor(?:es)?|servers?|nas'],
        ['phone', Smartphone, 'telefonos?|smartphones?|celular(?:es)?|tablets?|tabletas?'],
        ['board', Cpu, 'placas?|boards?|microcontrolador(?:es)?|microcontrollers?|mcu|devkit|dev kit|kit de desarrollo|fpga|teensy[a-z0-9]*|attiny[a-z0-9]*|atmega[a-z0-9]*|controlador(?:es)?|controllers?|sbc'],
        ['clock', Clock, 'rtc|ds3231|relojes?|reloj'],
        ['input', Keyboard, 'teclados?|keyboards?|botones|boton|pulsador(?:es)?|mouse|joystick|lector(?:es)?|scanner|escaner'],
        ['instrument', Gauge, 'analizador(?:es)?|multimetros?|osciloscopios?|balanzas?|calibrador(?:es)?|tacometros?'],
        ['printer', Printer, 'impresoras?|printers?'],
        ['enclosure', Box, 'carcasas?|cajas?|enclosures?|gabinetes?|estructuras?|soportes?|recubrimientos?'],
        ['cable', Cable, 'cables?|cableado|conector(?:es)?|connectors?|protoboards?|breadboards?|jumpers?|adaptador(?:es)?|adapters?'],
    ],
    software: [
        ['language', Code2, 'lenguajes?|languages?|firmware|scripts?|csharp|java|bash|shell|matlab'],
        ['library', Library, 'librerias?|library|libraries|bibliotecas?|frameworks?|sdk|toolkit|matplotlib|seaborn|pydicom|librosa|brainflow|psychopy|pillow|pil|pyaudio|pygame'],
        ['ai', BrainCircuit, 'modelos?|models?|algoritmos?|algorithms?|redes neuronales|red neuronal|neural|machine learning|aprendizaje|inteligencia artificial|artificial intelligence|random forest|svm|regresion|clustering|rcnn|c ?means|k ?means|fuzzy|xgboost|lightgbm|label studio|cvat|clasificador(?:es)?|classifiers?|cnn|lstm|llm|ia|ai'],
        ['platform', LayoutDashboard, 'dashboards?|tableros?|panel(?:es)?|plataformas?|thingspeak|blynk|chirpstack|platforms?|interfaz|interfaces?|hmi|scada'],
        ['app', Smartphone, 'app|apps|aplicacion movil|aplicaciones moviles|movil|mobile'],
        ['web', Globe, 'web|websockets?|api|apis|rest|http[s]?|servidor web|navegador'],
        ['database', Database, 'bases? de datos|databases?|bd|db|sql|nosql'],
        ['cloud', Cloud, 'nube|cloud|aws|azure|serverless'],
        ['security', ShieldCheck, 'cifrado|encryption|hashing|bcrypt|jwt|tokens?|tls|ssl|firewall|vpn|autenticacion|authentication|seguridad|security|honeypots?|fail2ban|cowrie|dionaea|zeek|suricata|yara|nmap|aircrack ng'],
    ],
};

const DEFAULT = { hardware: ['hardware', CircuitBoard], software: ['software', AppWindow] };

const compile = (keywords) => new RegExp(` (?:${keywords})(?= )`);
const BRAND_RULES = BRANDS.map((item) => ({ item, pattern: compile(item.keywords) }));
const GENERIC_RULES = Object.fromEntries(Object.entries(GENERIC).map(([kind, rules]) => [kind, rules.map(([category, Icon, keywords]) => ({ item: { category, Icon }, pattern: compile(keywords) }))]));

/** " raspberry pi 4 4 gb ": lowercase, no accents, every run of other characters one space. A lone C or R must stay the
    language only: NFKD turns «²» into 2 («I²C» → i2c, «R²» → r2), «º» into o («40 ºC» → 40 oc) and «℃» into «°C», a unit
    («°C» → grados); «C/C++» is C++, «c/ » is «con», C++ and C# stay words, «R-CNN» / «C-Means» join into one word and «Go/No-Go» (a
    test paradigm) is not the Go language. */
function normalizeTechName(name) {
    const plain = String(name ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/°\s*[cf](?![a-z0-9])/g, ' grados ')
        .replace(/(^|[^a-z0-9])c\s*\/\s*c\+\+/g, '$1 cpp ')
        .replace(/(^|\s)c\/(?=\s|$)/g, '$1 con ')
        .replace(/(^|[^a-z0-9])c\+\+/g, '$1 cpp ').replace(/(^|[^a-z0-9])c#/g, '$1 csharp ')
        .replace(/(^|[^a-z0-9])([cr])-(?=[a-z])/g, '$1$2')
        .replace(/(^|[^a-z0-9])go\s*\/\s*no[\s-]*go(?![a-z0-9])/g, '$1 gonogo ')
        .replace(/[^a-z0-9]+/g, ' ').trim();
    return ` ${plain} `;
}

/* The rule named first in the text; at the same place the longer keyword; then the order of the list. */
function firstMatch(rules, text) {
    let best = null;
    for (const rule of rules) {
        const found = rule.pattern.exec(text);
        if (!found) continue;
        if (!best || found.index < best.index || (found.index === best.index && found[0].length > best.length)) {
            best = { item: rule.item, index: found.index, length: found[0].length };
        }
    }
    return best?.item ?? null;
}

/* Backgrounds an icon sits on: the page white, the tint of each table (hardware .tn-journals, software .tn-events) and
   the row hover of each (index.css .tech-table-row:hover paints 7 % of the solid over the tint). */
const mix = (top, bottom, amount) => `#${[1, 3, 5].map((start) => {
    const value = Math.round(parseInt(top.slice(start, start + 2), 16) * amount + parseInt(bottom.slice(start, start + 2), 16) * (1 - amount));
    return value.toString(16).padStart(2, '0');
}).join('').toUpperCase()}`;
export const TABLE_BACKGROUNDS = [WHITE, TONES.journals.bg, TONES.events.bg, mix(TONES.journals.solid, TONES.journals.bg, 0.07), mix(TONES.events.solid, TONES.events.bg, 0.07)];

const toHsl = (hex) => {
    const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const light = (max + min) / 2;
    const delta = max - min;
    if (delta === 0) return [0, 0, light];
    const saturation = delta / (1 - Math.abs(2 * light - 1));
    const raw = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    return [(raw * 60 + 360) % 360, saturation, light];
};
const fromHsl = ([hue, saturation, light]) => {
    const chroma = (1 - Math.abs(2 * light - 1)) * saturation;
    const second = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
    const [r, g, b] = hue < 60 ? [chroma, second, 0] : hue < 120 ? [second, chroma, 0] : hue < 180 ? [0, chroma, second]
        : hue < 240 ? [0, second, chroma] : hue < 300 ? [second, 0, chroma] : [chroma, 0, second];
    const base = light - chroma / 2;
    return `#${[r, g, b].map((channel) => Math.round((channel + base) * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
};

/** S5: the official color when it reaches `min` (3:1, WCAG 1.4.11 non-text contrast) on every background; otherwise the
    nearest lightness of the same hue and saturation that does (darker first: the tables are light). */
export function readableColor(hex, backgrounds = TABLE_BACKGROUNDS, min = 3) {
    const color = hex.toUpperCase();
    const passes = (candidate) => backgrounds.every((background) => contrastRatio(candidate, background) >= min);
    if (passes(color)) return color;
    const [hue, saturation, light] = toHsl(color);
    for (let step = 0.01; step <= 1; step += 0.01) {
        for (const next of [light - step, light + step]) {
            if (next < 0 || next > 1) continue;
            const candidate = fromHsl([hue, saturation, next]);
            if (passes(candidate)) return candidate;
        }
    }
    return '#000000';
}

/** The icon of an item: { type: 'brand', slug, title, path, hex, color } (color = hex made readable on the table) or
    { type: 'generic', category, Icon } (a lucide-react component). `kind` is 'hardware' or 'software'. */
export function resolveTechIcon(name, kind) {
    const table = kind === 'software' ? 'software' : 'hardware';
    const text = normalizeTechName(name);
    const found = firstMatch(BRAND_RULES.filter((rule) => !rule.item.only || rule.item.only === table), text);
    if (found) {
        const { slug, title, path, hex } = found;
        return { type: 'brand', slug, title, path, hex, color: readableColor(hex) };
    }
    const generic = firstMatch(GENERIC_RULES[table], text);
    if (generic) return { type: 'generic', ...generic };
    const [category, Icon] = DEFAULT[table];
    return { type: 'generic', category, Icon };
}

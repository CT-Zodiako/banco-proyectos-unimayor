// T2 of odd/tasks/version-e-iconos.md (S4, S5, S7): every hardware and software item of a project gets an icon, matched
// from its free-text name. An official brand logo (Simple Icons, in the brand's own color made readable on the table)
// when the name mentions a brand, otherwise a generic lucide-react icon of its category.
// Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as simpleIcons from 'simple-icons';
import {
    AppWindow, Activity, BatteryCharging, Cable, Camera, CircuitBoard, Cloud, Code2, Cog, Cpu, Database, Globe, LayoutDashboard,
    Library, Lightbulb, MapPin, Mic, Monitor, Radio, ToggleRight, Volume2, Zap,
} from 'lucide-react';
import { BRANDS, TABLE_BACKGROUNDS, readableColor, resolveTechIcon } from '../src/lib/tech-icons.js';
import { TONES, WHITE, contrastRatio } from '../src/lib/palette.js';

const iconBySlug = new Map(Object.values(simpleIcons).filter((icon) => icon && icon.slug).map((icon) => [icon.slug, icon]));
const brandOf = (name, kind) => {
    const icon = resolveTechIcon(name, kind);
    return icon.type === 'brand' ? icon.slug : `generic:${icon.category}`;
};

const hue = (hex) => {
    const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const delta = max - Math.min(r, g, b);
    if (delta === 0) return null;
    const raw = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    return (raw * 60 + 360) % 360;
};

test('the examples of the plan get their official brand, the specific product before the generic word', () => {
    const cases = [
        ['Arduino Nano', 'hardware', 'arduino'],
        ['Arduino UNO', 'hardware', 'arduino'],
        ['ESP32-CAM', 'hardware', 'espressif'],
        ['ESP32-S3 DevKit', 'hardware', 'espressif'],
        ['ESP32 con sensor de corriente SCT-013', 'hardware', 'espressif'],
        ['Raspberry Pi Pico', 'hardware', 'raspberrypi'],
        ['Raspberry Pi 4 (4 GB)', 'hardware', 'raspberrypi'],
        ['Cámara Raspberry Pi v2', 'hardware', 'raspberrypi'],
        ['Jetson Orin Nano Developer Kit de 8 GB', 'hardware', 'nvidia'],
        ['STM32F411 (placa Black Pill)', 'hardware', 'stmicroelectronics'],
        ['Teléfono inteligente Android', 'hardware', 'android'],
        ['Node-RED', 'software', 'nodered'],
        ['Node.js', 'software', 'nodedotjs'],
        ['TensorFlow Lite', 'software', 'tensorflow'],
        ['TensorFlow Lite for Microcontrollers', 'software', 'tensorflow'],
        ['Python', 'software', 'python'],
        ['MQTT', 'software', 'mqtt'],
        ['Eclipse Mosquitto', 'software', 'eclipsemosquitto'],
        ['ESP-IDF', 'software', 'espressif'],
        ['Arduino IDE / PlatformIO', 'software', 'arduino'],
        ['scikit-learn', 'software', 'scikitlearn'],
        ['PostgreSQL con PostGIS', 'software', 'postgresql'],
        ['Grafana con InfluxDB', 'software', 'grafana'],
        ['InfluxDB y Grafana', 'software', 'influxdb'],
        ['Firmware en C++/Arduino', 'software', 'cplusplus'],
    ];
    for (const [name, kind, slug] of cases) assert.equal(brandOf(name, kind), slug, `${name} (${kind})`);
});

test('a brand icon is the Simple Icons path and hex of that brand, with a readable color', () => {
    const icon = resolveTechIcon('Raspberry Pi 4', 'hardware');
    const official = iconBySlug.get('raspberrypi');
    assert.equal(icon.type, 'brand');
    assert.equal(icon.title, official.title);
    assert.equal(icon.path, official.path);
    assert.equal(icon.hex, `#${official.hex}`);
    assert.match(icon.color, /^#[0-9A-F]{6}$/);
});

test('every brand of the map exists in the installed simple-icons package (no invented logos)', () => {
    assert.ok(BRANDS.length >= 40, `only ${BRANDS.length} brands`);
    for (const brand of BRANDS) {
        const official = iconBySlug.get(brand.slug);
        assert.ok(official, `${brand.slug} is not in simple-icons`);
        assert.equal(brand.path, official.path, brand.slug);
        assert.equal(brand.hex, `#${official.hex}`, brand.slug);
    }
});

test('case, accents and punctuation do not change the match', () => {
    for (const name of ['RASPBERRY PI 4', 'raspberry-pi 4', 'Raspberry  Pi_4']) assert.equal(brandOf(name, 'hardware'), 'raspberrypi', name);
    for (const name of ['NODE-RED', 'node red', 'Node‑RED (flujos)']) assert.equal(brandOf(name, 'software'), 'nodered', name);
    for (const name of ['Cámara USB', 'CAMARA USB', 'camara usb']) assert.equal(brandOf(name, 'hardware'), 'generic:camera', name);
    for (const name of ['Relé', 'RELE', 'Relés de 4 canales']) assert.equal(brandOf(name, 'hardware'), 'generic:relay', name);
    for (const name of ['Batería LiPo', 'BATERIA lipo']) assert.equal(brandOf(name, 'hardware'), 'generic:battery', name);
});

test('short names only match whole words: «C» and «R» are languages, not letters inside other words', () => {
    assert.equal(brandOf('C', 'software'), 'c');
    assert.equal(brandOf('Lenguaje C', 'software'), 'c');
    assert.equal(brandOf('R', 'software'), 'r');
    assert.equal(brandOf('Lenguaje R para estadística', 'software'), 'r');
    assert.equal(brandOf('C++', 'software'), 'cplusplus');
    for (const name of ['Cron', 'Cifrado AES', 'Random Forest', 'Regresión logística', 'Scripts de notificación', 'Alerta a más de 40°C', 'Umbral de 37 °C']) {
        const slug = brandOf(name, 'software');
        assert.ok(slug !== 'c' && slug !== 'r', `${name} became ${slug}`);
    }
    assert.equal(brandOf('React.js', 'software'), 'react');
    assert.equal(brandOf('ROS 2 Humble', 'software'), 'ros');
    assert.equal(brandOf('Node-RED', 'software'), 'nodered', 'Node-RED is not Node.js');
    assert.equal(brandOf('Despertador digital', 'hardware'), 'generic:hardware', 'esp inside a word is not Espressif');
    assert.equal(brandOf('Conector USB tipo C', 'hardware'), 'generic:cable', 'a single letter in a hardware name is not a language');
    assert.equal(brandOf('Software relevante', 'software'), 'generic:software');
});

test('items without a brand get a generic icon of their category', () => {
    const hardware = [
        ['Sensor de temperatura DS18B20', 'sensor', Activity],
        ['DHT22', 'sensor', Activity],
        ['Acelerómetro MPU6050', 'sensor', Activity],
        ['Servomotores', 'actuator', Cog],
        ['Motor DC con encoder', 'actuator', Cog],
        ['Relés de 4 canales', 'relay', ToggleRight],
        ['LEDs RGB', 'light', Lightbulb],
        ['Display OLED', 'display', Monitor],
        ['Pantalla táctil de 7 pulgadas', 'display', Monitor],
        ['Batería LiPo con módulo de carga TP4056', 'battery', BatteryCharging],
        ['Fuente de alimentación de 5 V', 'power', Zap],
        ['Cámara térmica FLIR Lepton 3.5', 'camera', Camera],
        ['Micrófono MEMS I2S INMP441', 'microphone', Mic],
        ['Buzzer', 'audio', Volume2],
        ['GPS NEO-6M', 'gps', MapPin],
        ['Módulo LoRa', 'wireless', Radio],
        ['Módulo RFID RC522', 'wireless', Radio],
        ['Teensy 4.1', 'board', Cpu],
        ['Cableado y protoboards', 'cable', Cable],
        ['Componente 1 del proyecto 1', 'hardware', CircuitBoard],
    ];
    for (const [name, category, Icon] of hardware) {
        const icon = resolveTechIcon(name, 'hardware');
        assert.equal(icon.type, 'generic', name);
        assert.equal(icon.category, category, name);
        assert.equal(icon.Icon, Icon, name);
    }
    const software = [
        ['Lenguaje C#', 'language', Code2],
        ['Librería de procesamiento de señales', 'library', Library],
        ['Plataforma de prueba Y', 'platform', LayoutDashboard],
        ['Dashboard web', 'platform', LayoutDashboard],
        ['Base de datos relacional', 'database', Database],
        ['Servicio en la nube', 'cloud', Cloud],
        ['API REST', 'web', Globe],
        ['Herramienta 1 del proyecto 1', 'software', AppWindow],
    ];
    for (const [name, category, Icon] of software) {
        const icon = resolveTechIcon(name, 'software');
        assert.equal(icon.type, 'generic', name);
        assert.equal(icon.category, category, name);
        assert.equal(icon.Icon, Icon, name);
    }
});

test('an empty or missing name still gets the generic icon of its table', () => {
    assert.equal(brandOf('', 'hardware'), 'generic:hardware');
    assert.equal(brandOf(undefined, 'software'), 'generic:software');
});

test('the table backgrounds are white, the two table tints and their hover', () => {
    for (const color of [WHITE, TONES.journals.bg, TONES.events.bg]) assert.ok(TABLE_BACKGROUNDS.includes(color), color);
    assert.ok(TABLE_BACKGROUNDS.length >= 5, 'the row hover of each table is included');
});

test('S5: every brand color reaches 3:1 on every table background, keeping its hue', () => {
    for (const brand of BRANDS) {
        const color = readableColor(brand.hex);
        for (const background of TABLE_BACKGROUNDS) {
            const ratio = contrastRatio(color, background);
            assert.ok(ratio >= 3, `${brand.slug}: ${color} on ${background} is ${ratio.toFixed(2)}:1`);
        }
        const before = hue(brand.hex);
        const after = hue(color);
        if (before !== null && after !== null) assert.ok(Math.abs(before - after) < 4 || Math.abs(before - after) > 356, `${brand.slug}: hue ${before} became ${after}`);
    }
});

test('S5: a yellow or near-white logo is darkened, a dark one keeps its official color', () => {
    for (const hex of ['#F7DF1E', '#FFFFFF', '#FAFAFA', '#A8B9CC', '#76B900']) {
        const color = readableColor(hex);
        assert.notEqual(color, hex, hex);
        for (const background of TABLE_BACKGROUNDS) assert.ok(contrastRatio(color, background) >= 3, `${hex} → ${color} on ${background}`);
    }
    assert.equal(readableColor('#00428A'), '#00428A');
    assert.equal(readableColor('#3776AB'), '#3776AB');
    // Real brands of the map: the yellow Hugging Face and Linux logos and the white Unity logo.
    for (const [name, hex] of [['Hugging Face Transformers', '#FFD21E'], ['Linux', '#FCC624'], ['Unity', '#FFFFFF']]) {
        const icon = resolveTechIcon(name, 'software');
        assert.equal(icon.hex, hex, name);
        assert.equal(icon.color, readableColor(hex), name);
        assert.notEqual(icon.color, hex, name);
    }
    const c = resolveTechIcon('Lenguaje C', 'software');
    assert.ok(contrastRatio(c.color, WHITE) >= 3, `C logo ${c.color}`);
});

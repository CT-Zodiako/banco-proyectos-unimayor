// T2 of odd/tasks/version-e-iconos.md (S4, S5): every row of the hardware and software tables shows an icon before the
// item name, for both data shapes (`hardware_tabla` / `software_tabla` objects and the plain `hardware` / `software`
// strings), on the project page and on the patent page. The icon is decorative (the name is in the same cell).
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import * as simpleIcons from 'simple-icons';
import { mockDataFetch, renderApp } from './helpers.jsx';
import { PROJECT_ID } from './fixtures.js';
import { projects } from '../fixtures/projects.mjs';
import { readableColor } from '../../src/lib/tech-icons.js';

const project = projects.find((p) => p.id === PROJECT_ID);
const official = (slug) => Object.values(simpleIcons).find((icon) => icon && icon.slug === slug);

/** The body rows of the table of a section («Hardware necesario», «Software y plataformas»). */
const rowsOf = (title) => {
    const section = screen.getByRole('heading', { level: 2, name: title }).closest('section');
    return within(section).getAllByRole('row').slice(1);
};
/** [name cell text, icon] of each row: the icon is the first element of the name cell (the second column). */
const iconRows = (title) => rowsOf(title).map((row) => {
    const cell = row.querySelectorAll('td')[1];
    return { text: cell.textContent, cell, icon: cell.querySelector('svg') };
});

const expectDecorativeIcons = (rows) => {
    expect(rows.length).toBeGreaterThan(0);
    for (const { icon, cell } of rows) {
        expect(icon).not.toBeNull();
        expect(icon.getAttribute('aria-hidden')).toBe('true');
        expect(icon.getAttribute('focusable')).toBe('false');
        // Before the name: the icon comes first in the cell, and it adds no text to it.
        expect(cell.querySelector('.tech-name').firstElementChild).toBe(icon);
    }
};

const expectBrand = (row, slug) => {
    const icon = official(slug);
    expect(row.icon.getAttribute('data-tech-icon')).toBe('brand');
    expect(row.icon.getAttribute('data-brand')).toBe(slug);
    expect(row.icon.getAttribute('viewBox')).toBe('0 0 24 24');
    expect(row.icon.querySelector('path').getAttribute('d')).toBe(icon.path);
    expect(row.icon.getAttribute('fill')).toBe(readableColor(`#${icon.hex}`));
};

describe('project page: an icon before every hardware and software item', () => {
    it('the table shape of the synthetic project gets one icon per row, generic for invented names', async () => {
        mockDataFetch();
        await renderApp(`/proyecto/${PROJECT_ID}`);
        await screen.findByRole('heading', { level: 1 });
        const hardware = iconRows('Hardware necesario');
        expect(hardware.map((row) => row.text)).toEqual(project.hardware_tabla.map((item) => item.componente));
        expectDecorativeIcons(hardware);
        hardware.forEach((row) => expect(row.icon.getAttribute('data-tech-icon')).toBe('hardware'));
        const software = iconRows('Software y plataformas');
        expect(software.map((row) => row.text)).toEqual(project.software_tabla.map((item) => item.herramienta));
        expectDecorativeIcons(software);
        software.forEach((row) => expect(row.icon.getAttribute('data-tech-icon')).toBe('software'));
    });

    it('the plain string shape gets official logos for brands and category icons for the rest', async () => {
        const plain = {
            ...project,
            hardware_tabla: undefined,
            software_tabla: undefined,
            hardware: ['Arduino Nano', 'ESP32-CAM', 'Sensor DHT22', 'Relé de 2 canales'],
            software: ['Node-RED', 'TensorFlow Lite', 'Base de datos local'],
        };
        globalThis.__readCollection = async (name) => (name === 'proyectos' ? [{ id: 'detalle_01', items: projects.map((p) => (p.id === PROJECT_ID ? plain : p)) }] : []);
        mockDataFetch();
        await renderApp(`/proyecto/${PROJECT_ID}`);
        await screen.findByRole('heading', { level: 1 });
        const hardware = iconRows('Hardware necesario');
        expect(hardware.map((row) => row.text)).toEqual(plain.hardware);
        expectDecorativeIcons(hardware);
        expectBrand(hardware[0], 'arduino');
        expectBrand(hardware[1], 'espressif');
        expect(hardware[2].icon.getAttribute('data-tech-icon')).toBe('sensor');
        expect(hardware[3].icon.getAttribute('data-tech-icon')).toBe('relay');
        const software = iconRows('Software y plataformas');
        expect(software.map((row) => row.text)).toEqual(plain.software);
        expectDecorativeIcons(software);
        expectBrand(software[0], 'nodered');
        expectBrand(software[1], 'tensorflow');
        expect(software[2].icon.getAttribute('data-tech-icon')).toBe('database');
    });
});

const idea = (id, contenido) => ({ id, source: 'idea', area: 'SBC-IoT', familia: 'IoT y sistemas embebidos', titulo: `Idea de prueba ${id}`, proteccion: 'Modelo de utilidad', probabilidad: 'Media', indice: 50, data: { Puntaje: 50 }, contenido: { objetivos: ['🎯 Objetivo General: Objetivo de prueba.'], pasos: ['Paso de prueba'], ...contenido } });
const PATENTES = [
    idea('SBC-1', {
        hardware_tabla: [
            { componente: 'Raspberry Pi Pico', categoria: 'Microcontrolador', funcion: 'Controla el nodo.' },
            { componente: 'Servomotor SG90', categoria: 'Actuador', funcion: 'Mueve la compuerta.' },
        ],
        software_tabla: [
            { herramienta: 'Python', tipo: 'Lenguaje', descripcion: 'Firmware.' },
            { herramienta: 'MQTT', tipo: 'Protocolo', descripcion: 'Envía los datos.' },
            { herramienta: 'Plataforma de prueba Y', tipo: 'Plataforma / Servicio en la Nube', descripcion: 'Guarda los datos.' },
        ],
    }),
    idea('SBC-2', { hardware: ['ESP32-S3', 'Batería LiPo'], software: ['Arduino IDE', 'Servicio en la nube'] }),
];

describe('patent page: the same icons in the tables of an idea', () => {
    it('the table shape', async () => {
        globalThis.__loadBank = () => Promise.resolve(PATENTES);
        mockDataFetch();
        await renderApp('/patente/SBC-1');
        await screen.findByRole('heading', { level: 1, name: /Idea de prueba SBC-1/ });
        const hardware = iconRows('Hardware necesario');
        expect(hardware.map((row) => row.text)).toEqual(['Raspberry Pi Pico', 'Servomotor SG90']);
        expectDecorativeIcons(hardware);
        expectBrand(hardware[0], 'raspberrypi');
        expect(hardware[1].icon.getAttribute('data-tech-icon')).toBe('actuator');
        const software = iconRows('Software y plataformas');
        expectDecorativeIcons(software);
        expectBrand(software[0], 'python');
        expectBrand(software[1], 'mqtt');
        expect(software[2].icon.getAttribute('data-tech-icon')).toBe('platform');
    });

    it('the plain string shape', async () => {
        globalThis.__loadBank = () => Promise.resolve(PATENTES);
        mockDataFetch();
        await renderApp('/patente/SBC-2');
        await screen.findByRole('heading', { level: 1, name: /Idea de prueba SBC-2/ });
        const hardware = iconRows('Hardware necesario');
        expect(hardware.map((row) => row.text)).toEqual(['ESP32-S3', 'Batería LiPo']);
        expectDecorativeIcons(hardware);
        expectBrand(hardware[0], 'espressif');
        expect(hardware[1].icon.getAttribute('data-tech-icon')).toBe('battery');
        const software = iconRows('Software y plataformas');
        expectDecorativeIcons(software);
        expectBrand(software[0], 'arduino');
        expect(software[1].icon.getAttribute('data-tech-icon')).toBe('cloud');
    });
});

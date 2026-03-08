export const CHARACTERS = [
    {
        id: 'saitama',
        name: 'Saitama',
        class: 'Heroe S',
        file: 'saitama.png',
        stats: { hp: 100, atk: 90, def: 80, spd: 70 },
        skills: [
            { name: 'Golpe Normal', cooldown: 2, multiplier: 1.0, type: 'physical', effect: null },
            { name: 'Golpes Consecutivos', cooldown: 5, multiplier: 1.8, type: 'physical', effect: null },
            { name: 'Golpe Serio', cooldown: 10, multiplier: 3.0, type: 'physical', effect: null }
        ],
        passive: { name: 'Serious Punch', type: 'instant_ko', chance: 0.08, description: 'Cada ataque tiene 8% de probabilidad de KO instantaneo' },
        particleColor: { r: 255, g: 200, b: 50 }
    },
    {
        id: 'genos',
        name: 'Genos',
        class: 'Heroe S',
        file: 'Genos.png',
        stats: { hp: 85, atk: 85, def: 60, spd: 80 },
        skills: [
            { name: 'Golpes Ametralladora', cooldown: 2, multiplier: 1.0, type: 'fire', effect: null },
            { name: 'Incinerar', cooldown: 5, multiplier: 1.8, type: 'fire', effect: null },
            { name: 'Autodestruccion', cooldown: 10, multiplier: 3.0, type: 'fire', effect: { type: 'self_damage', value: 0.2 } }
        ],
        passive: null,
        particleColor: { r: 255, g: 100, b: 30 }
    },
    {
        id: 'tatsumaki',
        name: 'Tatsumaki',
        class: 'Heroe S',
        file: 'Tatsumaki.png',
        stats: { hp: 70, atk: 95, def: 50, spd: 85 },
        skills: [
            { name: 'Aplastamiento Psiquico', cooldown: 2, multiplier: 1.0, type: 'psychic', effect: null },
            { name: 'Tormenta de Escombros', cooldown: 5, multiplier: 1.8, type: 'psychic', effect: null },
            { name: 'Barrera', cooldown: 8, multiplier: 0, type: 'psychic', effect: { type: 'barrier', duration: 4, reduction: 0.5 } }
        ],
        passive: null,
        particleColor: { r: 50, g: 255, b: 200 }
    },
    {
        id: 'boros',
        name: 'Boros',
        class: 'Villano',
        file: 'Boros.png',
        stats: { hp: 95, atk: 90, def: 70, spd: 85 },
        skills: [
            { name: 'Disparo de Energia', cooldown: 2, multiplier: 1.0, type: 'energy', effect: null },
            { name: 'Explosion Meteorica', cooldown: 5, multiplier: 2.0, type: 'energy', effect: null },
            { name: 'Canon Estrella Colapsante', cooldown: 12, multiplier: 3.5, type: 'energy', effect: null }
        ],
        passive: null,
        particleColor: { r: 100, g: 50, b: 255 }
    },
    {
        id: 'garou',
        name: 'Garou',
        class: 'Villano',
        file: 'Garou.png',
        stats: { hp: 90, atk: 88, def: 75, spd: 90 },
        skills: [
            { name: 'Puno del Flujo de Agua', cooldown: 2, multiplier: 1.0, type: 'physical', effect: null },
            { name: 'Corte de Hierro Torbellino', cooldown: 5, multiplier: 1.8, type: 'physical', effect: null },
            { name: 'Garra del Monstruo', cooldown: 10, multiplier: 2.5, type: 'physical', effect: null }
        ],
        passive: { name: 'Evolucionar', type: 'evolve', threshold: 0.5, boost: 0.2, description: 'Al 50% de HP, todos los stats aumentan 20%' },
        particleColor: { r: 200, g: 50, b: 50 }
    },
    {
        id: 'bang',
        name: 'Bang',
        class: 'Heroe S',
        file: 'Bang.png',
        stats: { hp: 80, atk: 82, def: 85, spd: 75 },
        skills: [
            { name: 'Puno Devastador', cooldown: 2, multiplier: 1.0, type: 'physical', effect: null },
            { name: 'Deflectar', cooldown: 5, multiplier: 0, type: 'physical', effect: { type: 'counter', reflection: 0.5 } },
            { name: 'Aliento del Despertar', cooldown: 10, multiplier: 0, type: 'physical', effect: { type: 'buff', stat: 'atk_spd', value: 0.3, duration: 5 } }
        ],
        passive: null,
        particleColor: { r: 180, g: 180, b: 255 }
    },
    {
        id: 'fubuki',
        name: 'Fubuki',
        class: 'Heroe B',
        file: 'Fubuki.png',
        stats: { hp: 65, atk: 70, def: 55, spd: 70 },
        skills: [
            { name: 'Golpe Psiquico', cooldown: 2, multiplier: 1.0, type: 'psychic', effect: null },
            { name: 'Tormenta Infernal', cooldown: 5, multiplier: 1.8, type: 'psychic', effect: null },
            { name: 'Escudo Psiquico', cooldown: 8, multiplier: 0, type: 'psychic', effect: { type: 'shield' } }
        ],
        passive: null,
        particleColor: { r: 50, g: 200, b: 100 }
    },
    {
        id: 'sonic',
        name: 'Sonic',
        class: 'Neutral',
        file: 'Sonic.png',
        stats: { hp: 60, atk: 75, def: 45, spd: 99 },
        skills: [
            { name: 'Patada del Viento', cooldown: 1.5, multiplier: 0.9, type: 'slash', effect: null },
            { name: 'Entierro de Diez Sombras', cooldown: 5, multiplier: 1.8, type: 'slash', effect: null },
            { name: 'Imagen Residual', cooldown: 7, multiplier: 0, type: 'slash', effect: { type: 'dodge' } }
        ],
        passive: null,
        particleColor: { r: 200, g: 200, b: 255 }
    },
    {
        id: 'metalbat',
        name: 'Metal Bat',
        class: 'Heroe S',
        file: 'MetalBat.png',
        stats: { hp: 85, atk: 80, def: 65, spd: 70 },
        skills: [
            { name: 'Golpe Salvaje', cooldown: 2, multiplier: 1.0, type: 'physical', effect: null },
            { name: 'Jonron', cooldown: 5, multiplier: 2.0, type: 'physical', effect: null },
            { name: 'Golpe Desesperado', cooldown: 10, multiplier: 2.5, type: 'physical', effect: null }
        ],
        passive: { name: 'Espiritu de Lucha', type: 'low_hp_boost', maxBoost: 0.5, description: 'ATK aumenta conforme baja HP (hasta +50%)' },
        particleColor: { r: 255, g: 150, b: 50 }
    },
    {
        id: 'atomicsamurai',
        name: 'Atomic Samurai',
        class: 'Heroe S',
        file: 'AtomicSamurai.png',
        stats: { hp: 75, atk: 92, def: 55, spd: 80 },
        skills: [
            { name: 'Corte Atomico', cooldown: 2, multiplier: 1.1, type: 'slash', effect: null },
            { name: 'Corte Concentrado', cooldown: 5, multiplier: 2.0, type: 'slash', effect: null },
            { name: 'Corte Atomico Enfocado', cooldown: 10, multiplier: 3.0, type: 'slash', effect: null }
        ],
        passive: null,
        particleColor: { r: 220, g: 220, b: 240 }
    },
    {
        id: 'king',
        name: 'King',
        class: 'Heroe S',
        file: 'King.png',
        stats: { hp: 50, atk: 30, def: 30, spd: 40 },
        skills: [
            { name: 'Motor de King', cooldown: 3, multiplier: 0, type: 'physical', effect: { type: 'debuff', stat: 'atk', value: 0.2, duration: 3 } },
            { name: 'Esquiva Afortunada', cooldown: 4, multiplier: 0, type: 'physical', effect: { type: 'dodge_chance', chance: 0.7 } },
            { name: 'Presencia Abrumadora', cooldown: 8, multiplier: 0, type: 'physical', effect: { type: 'debuff', stat: 'def', value: 0.3, duration: 4 } }
        ],
        passive: { name: 'Suerte Suprema', type: 'instant_ko', chance: 0.15, description: '15% de probabilidad de KO instantaneo por ataque' },
        particleColor: { r: 255, g: 215, b: 0 }
    },
    {
        id: 'darkshine',
        name: 'Darkshine',
        class: 'Heroe S',
        file: 'Darkshine.png',
        stats: { hp: 95, atk: 78, def: 95, spd: 55 },
        skills: [
            { name: 'Bazooka Superaleacion', cooldown: 2, multiplier: 1.0, type: 'physical', effect: null },
            { name: 'Placaje', cooldown: 5, multiplier: 1.8, type: 'physical', effect: null },
            { name: 'Musculo Superaleacion', cooldown: 8, multiplier: 0, type: 'physical', effect: { type: 'buff', stat: 'def', value: 0.5, duration: 5 } }
        ],
        passive: null,
        particleColor: { r: 255, g: 200, b: 100 }
    }
];

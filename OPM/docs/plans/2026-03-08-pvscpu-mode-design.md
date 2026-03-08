# Modo Jugador vs CPU — Documento de Diseno

## Resumen

Modo de juego donde el Jugador 1 controla manualmente a un personaje contra un oponente CPU. Se integra al juego existente (CPU vs CPU) sin modificar la arquitectura base, reutilizando el mismo sistema de combate con un flag de modo.

## Objetivo

Agregar interactividad al juego: en lugar de solo observar peleas automaticas, el jugador elige cuando y que habilidad usar, convirtiendo el auto-battle en un juego de accion/estrategia en tiempo real.

## Decision Arquitectonica Clave

**Reutilizar estados existentes con un flag `gameMode`** en lugar de agregar nuevos estados al state machine.

Alternativa descartada: crear estados separados (`PVSCPU_SELECT`, `PVSCPU_FIGHTING`, `PVSCPU_RESULT`). Esto duplicaria logica innecesariamente ya que el flujo de pantallas es identico — solo cambia quien controla al Fighter 1.

```
gameMode: 'auto' | 'pvscpu'
```

- El modo se selecciona en el menu principal
- Se propaga a `CombatEngine` como parametro de constructor
- El `Renderer` lo recibe en cada frame para decidir que UI mostrar
- Los torneos siempre usan `'auto'` independientemente del `gameMode`

## Flujo del Jugador

```
Menu → "Jugador vs CPU" → Seleccion (igual que Pelea Rapida)
→ Combate (P1 manual, P2 CPU) → Resultado → Revancha / Menu
```

### Seleccion de Personaje
- Identica a Pelea Rapida: left-click = P1, right-click = P2
- El jugador controla al personaje asignado como P1 (izquierda)

### Durante el Combate
1. El jugador ve 3 botones de habilidad en la parte inferior de la pantalla
2. Cada boton muestra: nombre de habilidad, tecla (1/2/3), barra de cooldown
3. El jugador activa habilidades via teclado o click
4. La CPU (P2) ataca automaticamente con la IA existente
5. El combate termina cuando un luchador llega a 0 HP

## Arquitectura de Input

### Flujo de Datos

```
Keyboard (1/2/3)  ─┐
                    ├──→ Game.pendingSkillKey ──→ combat.setPlayerSkill(idx)
Mouse Click        ─┘         │                          │
                              │                          ▼
                              │              combat.pendingPlayerSkill
                              │                          │
                              ▼                          ▼
                     Reset a null          processPlayerInput() en update()
                                                         │
                                                         ▼
                                              executeSkill() (misma funcion
                                               que usa la IA)
```

### Captura de Input (Game class — main.js)

**Teclado:**
```javascript
window.addEventListener('keydown', (e) => {
    // Guard: solo activo en combate pvscpu
    if (this.state === STATES.FIGHTING && this.gameMode === 'pvscpu') {
        if (['1', '2', '3'].includes(e.key)) {
            this.pendingSkillKey = parseInt(e.key) - 1; // 0-indexed
        }
    }
});
```

**Click en botones de skill:**
```javascript
// En update(), dentro del caso FIGHTING:
const skillIdx = this.renderer.getClickedSkillButton(this.mousePos);
if (skillIdx >= 0) {
    this.combat.setPlayerSkill(skillIdx);
}
```

### Validacion de Input (CombatEngine — combat.js)

El input del jugador se valida en `processPlayerInput()` en el siguiente tick de update:

```javascript
processPlayerInput() {
    if (this.pendingPlayerSkill === null) return;   // No hay input pendiente
    if (this.f1.state !== 'idle') return;            // Fighter animandose
    if (this.f1.currentHp <= 0) return;              // Fighter derrotado

    const skillIdx = this.pendingPlayerSkill;
    this.pendingPlayerSkill = null;                  // Consumir input

    if (skillIdx < 0 || skillIdx >= skills.length) return;  // Index invalido
    if (this.f1.cooldowns[skillIdx] > 0) return;            // En cooldown

    this.executeSkill(this.f1, this.f2, skill, skillIdx);   // Misma funcion que IA
}
```

### Por que un tick de delay?

El input se almacena como `pendingPlayerSkill` y se procesa en el siguiente `update()` en lugar de ejecutarse inmediatamente. Razones:

1. **Consistencia**: La IA tambien decide y ejecuta dentro de `update()`. Ambos sistemas usan el mismo timing.
2. **Prevenir race conditions**: Si el skill se ejecutara durante el handler de evento, podria interferir con el estado de animacion/accion que se esta procesando.
3. **Un solo punto de ejecucion**: Toda la logica de combate pasa por `update()`, facilitando debugging y mantenimiento.

## Modificaciones al CombatEngine

### Constructor
```javascript
constructor(fighter1, fighter2, effectsManager, audioManager, gameLoop, mode = 'auto')
```

Nuevo parametro `mode` (default `'auto'` para backward compatibility).

### Bucle de Update

```javascript
// AI para fighters (P1 usa input del jugador en pvscpu)
if (this.mode === 'pvscpu') {
    this.processPlayerInput();   // Player controla P1
} else {
    this.tryAttack(this.f1, this.f2);  // IA controla P1
}
this.tryAttack(this.f2, this.f1);      // IA siempre controla P2
```

La unica diferencia es que en pvscpu, `tryAttack()` para f1 se reemplaza con `processPlayerInput()`. Todo lo demas (cooldowns, evoluciones, KO, efectos) es identico.

### Metodos Nuevos

| Metodo | Responsabilidad |
|--------|----------------|
| `setPlayerSkill(index)` | Recibe input del jugador, valida rango, almacena como pendiente |
| `processPlayerInput()` | Consume input pendiente, valida cooldown/estado, ejecuta skill |

## UI del Modo PvsCPU

### Menu Principal

Nuevo boton entre "Pelea Rapida" y "Torneo":

```
┌─────────────────────────────┐
│     Pelea Rapida            │  y=380, color #e63946
├─────────────────────────────┤
│     Jugador vs CPU          │  y=460, color #2a9d8f (teal)
├─────────────────────────────┤
│     Torneo                  │  y=540, color #457b9d
└─────────────────────────────┘
```

Subtitulo actualizado: `'Jugador vs CPU | CPU vs CPU - 12 Luchadores'`

### Botones de Habilidad (Renderer — renderer.js)

Tres botones centrados en la parte inferior de la pantalla de combate:

```
┌──────────────────────────────────────────────────┐
│                  PANTALLA DE COMBATE              │
│                                                    │
│    [P1]                                  [P2]      │
│                                                    │
│              REGISTRO DE COMBATE                   │
│              (desplazado 85px arriba)              │
│                                                    │
│     ┌─────────┐  ┌─────────┐  ┌─────────┐        │
│     │ Skill 1 │  │ Skill 2 │  │ Skill 3 │        │
│     │  [1]    │  │  [2]    │  │  [3]    │        │
│     │ ███████ │  │ █████░░ │  │ ░░░░░░░ │        │
│     └─────────┘  └─────────┘  └─────────┘        │
└──────────────────────────────────────────────────┘
```

**Dimensiones:** 150x60px por boton, gap de 10px, centrados horizontalmente.

**Estados visuales:**

| Estado | Fondo | Borde | Texto |
|--------|-------|-------|-------|
| Ready | Verde semi-transparente | Verde con glow | Blanco |
| Ready + Hover | Verde mas brillante | Verde con glow fuerte | Blanco |
| En Cooldown | Gris oscuro | Gris | Gris |
| Cooldown + Click | Flash rojo (0.3s) | Rojo | Gris |

**Elementos por boton:**
- Nombre de skill (truncado a 16 chars)
- Indicador de tecla: `[1]`, `[2]`, `[3]` en dorado (o gris si en cooldown)
- Barra de progreso de cooldown (4px de alto, en la base del boton)

### Feedback de Cooldown

Cuando el jugador intenta usar una skill en cooldown (via teclado o click):

```javascript
triggerSkillFlash(index) {
    this.failedSkillFlash = { index, timer: 0.3 }; // 300ms de flash rojo
}
```

El flash se renderiza como overlay rojo con opacidad decreciente sobre el boton correspondiente. Provee retroalimentacion inmediata sin texto adicional.

### Elementos Ocultos en PvsCPU

- **Boton de velocidad (x1/x2/x4)**: Oculto. La velocidad se bloquea en x1 para que el jugador humano tenga tiempo justo de reaccionar.
- **Log de combate**: Desplazado 85px hacia arriba para no solaparse con los botones de skill.

## Restricciones de Diseno

### Velocidad Bloqueada

En modo auto, el jugador puede acelerar a x2 o x4. En pvscpu esto haria el juego injugable porque:
1. Los cooldowns se reducen el doble/cuadruple
2. La CPU ataca el doble/cuadruple de rapido
3. El humano no puede reaccionar tan rapido

Solucion: el boton de velocidad no se renderiza y `gameLoop.setSpeed(1)` se mantiene fijo.

### Torneos Siempre Auto

Los torneos usan 12 peleas en bracket de eliminacion. Forzar al jugador a jugar todas manualmente seria tedioso. Decicion: `tournament fights → mode = 'auto'` siempre.

```javascript
const combatMode = (nextState === STATES.FIGHTING) ? this.gameMode : 'auto';
```

### Input Guard

El listener de teclado solo procesa input cuando:
1. `this.state === STATES.FIGHTING` (no en menus, seleccion, resultados)
2. `this.gameMode === 'pvscpu'` (no en modo auto)

Esto previene side effects de teclas presionadas fuera de contexto.

## Archivos Modificados

| Archivo | Cambios |
|---------|---------|
| `js/combat.js` | Parametro `mode`, `setPlayerSkill()`, `processPlayerInput()`, condicional en `update()` |
| `js/main.js` | `gameMode` state, keyboard listener, click handling para skills, menu button, propagacion de modo |
| `js/renderer.js` | `drawSkillButtons()`, `getClickedSkillButton()`, `triggerSkillFlash()`, ocultar speed button, reposicionar log |
| `js/ui.js` | Boton "Jugador vs CPU" en menu, subtitulo actualizado |
| `tests/test.html` | 45+ assertions para pvscpu: CombatEngine, regresion auto, skill buttons, menu, log positioning |

## Compatibilidad con Modo Auto

Todos los cambios son backward compatible. El parametro `mode` tiene default `'auto'`, asi que:

- Pelea Rapida: `CombatEngine(..., 'auto')` — comportamiento identico al original
- Torneo: `CombatEngine(..., 'auto')` — forzado independientemente de `gameMode`
- Jugador vs CPU: `CombatEngine(..., 'pvscpu')` — nuevo comportamiento

La funcion `executeSkill()` es compartida entre IA y jugador. No hay logica duplicada.

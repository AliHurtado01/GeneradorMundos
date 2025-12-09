document.getElementById('generateBtn').addEventListener('click', generateWorld);

function generateWorld() {
    // 1. Leer Configuración del Formulario
    const mapSize = parseInt(document.getElementById('mapSize').value);
    const maxOccupiedPercent = parseInt(document.getElementById('maxOccupied').value);
    
    // Configuración de tipos de zonas
    const configs = {
        nature: {
            type: 'nature',
            minZones: parseInt(document.getElementById('natMinZones').value),
            maxZones: parseInt(document.getElementById('natMaxZones').value),
            zoneMaxSize: parseInt(document.getElementById('natZoneMaxSize').value),
            totalMaxSize: parseInt(document.getElementById('natTotalMaxSize').value),
            currentTotalSize: 0,
            colorClass: 'nature'
        },
        urban: {
            type: 'urban',
            minZones: parseInt(document.getElementById('urbMinZones').value),
            maxZones: parseInt(document.getElementById('urbMaxZones').value),
            zoneMaxSize: parseInt(document.getElementById('urbZoneMaxSize').value),
            totalMaxSize: parseInt(document.getElementById('urbTotalMaxSize').value),
            currentTotalSize: 0,
            colorClass: 'urban'
        },
        commercial: {
            type: 'commercial',
            minZones: parseInt(document.getElementById('comMinZones').value),
            maxZones: parseInt(document.getElementById('comMaxZones').value),
            zoneMaxSize: parseInt(document.getElementById('comZoneMaxSize').value),
            totalMaxSize: parseInt(document.getElementById('comTotalMaxSize').value),
            currentTotalSize: 0,
            colorClass: 'commercial'
        }
    };

    // Inicialización del Grid (Matriz vacía)
    // null indica parcela vacía
    let grid = Array(mapSize).fill(null).map(() => Array(mapSize).fill(null));
    let activeZones = []; // Lista de zonas vivas
    let zoneIdCounter = 1;

    // --- PASO 1: Inicialización y Selección de número de zonas---
    const zoneTypes = ['nature', 'urban', 'commercial'];
    
    zoneTypes.forEach(type => {
        const conf = configs[type];
        // Selecciona aleatoriamente el número de zonas entre min y max
        const numZones = getRandomInt(conf.minZones, conf.maxZones);
        
        for(let i=0; i < numZones; i++) {
            activeZones.push({
                id: zoneIdCounter++,
                type: type,
                parcels: [], // Lista de coordenadas {x, y} que pertenecen a esta zona
                finished: false // Si ya no puede crecer más
            });
        }
    });

    // --- PASO 2: Germen (Puntos de partida aleatorios)---
    activeZones.forEach(zone => {
        let placed = false;
        let attempts = 0;
        // Intentamos buscar un punto libre
        while(!placed && attempts < 100) {
            const x = getRandomInt(0, mapSize - 1);
            const y = getRandomInt(0, mapSize - 1);

            if (grid[y][x] === null) {
                // Asignar parcela
                grid[y][x] = zone.id;
                zone.parcels.push({x, y});
                configs[zone.type].currentTotalSize++;
                placed = true;
            }
            attempts++;
        }
        // Si no se pudo plantar el germen, marcamos la zona como finalizada para que no intente crecer
        if (!placed) zone.finished = true;
    });

    // --- PASO 3: Crecimiento---
    const totalMapPixels = mapSize * mapSize;
    const maxPixels = Math.floor(totalMapPixels * (maxOccupiedPercent / 100));
    let currentOccupied = activeZones.reduce((sum, z) => sum + z.parcels.length, 0);

    let growing = true;

    // Bucle principal de crecimiento
    while (growing && currentOccupied < maxPixels) {
        let growthInThisLoop = 0;

        activeZones.forEach(zone => {
            const conf = configs[zone.type];

            // Verificaciones de límites
            if (zone.finished) return;
            if (zone.parcels.length >= conf.zoneMaxSize) return;
            if (conf.currentTotalSize >= conf.totalMaxSize) return;

            // 1. Elige una parcela de esa zona aleatoriamente
            const randomParcelIndex = getRandomInt(0, zone.parcels.length - 1);
            const origin = zone.parcels[randomParcelIndex];

            // 2. Elige una dirección aleatoria (Arriba, Abajo, Izquierda, Derecha)
            const directions = [
                {dx: 0, dy: -1}, // Arriba
                {dx: 0, dy: 1},  // Abajo
                {dx: -1, dy: 0}, // Izquierda
                {dx: 1, dy: 0}   // Derecha
            ];
            const dir = directions[getRandomInt(0, 3)];
            
            const targetX = origin.x + dir.dx;
            const targetY = origin.y + dir.dy;

            // 3. Verifica si es válida (dentro del mapa y vacía)
            // "Si se llega a otra zona o te sales... la zona no crecerá en esta iteración"
            if (targetX >= 0 && targetX < mapSize && targetY >= 0 && targetY < mapSize) {
                if (grid[targetY][targetX] === null) {
                    // Éxito: Crece
                    grid[targetY][targetX] = zone.id;
                    zone.parcels.push({x: targetX, y: targetY});
                    conf.currentTotalSize++;
                    currentOccupied++;
                    growthInThisLoop++;
                }
            }
        });

        // Si ninguna zona pudo crecer en este ciclo completo, detenemos para evitar bucles infinitos
        if (growthInThisLoop === 0) {
            growing = false;
        }
    }

    // --- PASO 4: Mostrar el mapa generado---
    renderMap(grid, mapSize, activeZones, configs);
}

// Función auxiliar para renderizar en el DOM
function renderMap(grid, size, zones, configs) {
    const container = document.getElementById('world-container');
    container.innerHTML = ''; // Limpiar previsualización anterior
    
    // Configurar el Grid CSS dinámicamente según el tamaño del mapa
    container.style.gridTemplateColumns = `repeat(${size}, 10px)`;
    container.style.gridTemplateRows = `repeat(${size}, 10px)`;

    // Mapa rápido de ID de zona a su configuración para saber el color
    const zoneMap = {};
    zones.forEach(z => zoneMap[z.id] = z.type);

    for(let y = 0; y < size; y++) {
        for(let x = 0; x < size; x++) {
            const cellId = grid[y][x];
            const div = document.createElement('div');
            div.classList.add('parcel');

            if (cellId !== null) {
                // Es una parcela ocupada
                const type = zoneMap[cellId];
                div.classList.add(configs[type].colorClass);
                div.textContent = cellId; // Mostrar ID 
                div.title = `Zona ${cellId} (${type})`; // Tooltip extra
            }
            container.appendChild(div);
        }
    }
}

// Utilidad matemática
function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}
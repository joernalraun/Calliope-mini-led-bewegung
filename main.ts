interface Sand {
    x: number
    y: number
    targetX: number
    targetY: number
}

let sand: Sand[] = []
let sandCount = 8
let smoothness = 0.15  // Geschmeidigkeit der Bewegung (0.1 = langsam, 0.3 = schnell)

// Initialisiere Sand mit Fließkomma-Koordinaten
function initializeSand() {
    sand = []
    sand.push({ x: 1, y: 1, targetX: 1, targetY: 1 })
    sand.push({ x: 3, y: 1, targetX: 3, targetY: 1 })
    sand.push({ x: 0, y: 2, targetX: 0, targetY: 2 })
    sand.push({ x: 2, y: 2, targetX: 2, targetY: 2 })
    sand.push({ x: 4, y: 2, targetX: 4, targetY: 2 })
    sand.push({ x: 1, y: 3, targetX: 1, targetY: 3 })
    sand.push({ x: 3, y: 3, targetX: 3, targetY: 3 })
    sand.push({ x: 2, y: 4, targetX: 2, targetY: 4 })
}

// Prüfe ob ganzzahlige Position besetzt ist
function isOccupied(x: number, y: number, ignoreIndex: number = -1): boolean {
    for (let i = 0; i < sand.length; i++) {
        if (i === ignoreIndex) continue
        let roundedX = Math.round(sand[i].targetX)
        let roundedY = Math.round(sand[i].targetY)
        if (roundedX === x && roundedY === y) {
            return true
        }
    }
    return false
}

// Berechne neue Zielposition basierend auf Schwerkraft
function calculateTarget(index: number, gravityX: number, gravityY: number): { x: number, y: number } {
    let currentTargetX = sand[index].targetX
    let currentTargetY = sand[index].targetY

    // Bestimme gewünschte Bewegungsrichtung
    let moveX = 0
    let moveY = 0

    if (Math.abs(gravityX) > 0.2) {
        moveX = gravityX > 0 ? 1 : -1
    }
    if (Math.abs(gravityY) > 0.2) {
        moveY = gravityY > 0 ? 1 : -1
    }

    // Versuche Bewegung in beide Richtungen
    if (moveX !== 0 && moveY !== 0) {
        let newX = currentTargetX + moveX
        let newY = currentTargetY + moveY
        if (newX >= 0 && newX <= 4 && newY >= 0 && newY <= 4) {
            if (!isOccupied(Math.round(newX), Math.round(newY), index)) {
                return { x: newX, y: newY }
            }
        }
    }

    // Versuche nur horizontale Bewegung
    if (moveX !== 0) {
        let newX = currentTargetX + moveX
        if (newX >= 0 && newX <= 4) {
            if (!isOccupied(Math.round(newX), Math.round(currentTargetY), index)) {
                return { x: newX, y: currentTargetY }
            }
        }
    }

    // Versuche nur vertikale Bewegung
    if (moveY !== 0) {
        let newY = currentTargetY + moveY
        if (newY >= 0 && newY <= 4) {
            if (!isOccupied(Math.round(currentTargetX), Math.round(newY), index)) {
                return { x: currentTargetX, y: newY }
            }
        }
    }

    // Keine Bewegung möglich
    return { x: currentTargetX, y: currentTargetY }
}

// Interpoliere zwischen aktueller und Zielposition
function interpolatePosition(current: number, target: number): number {
    return current + (target - current) * smoothness
}

// Zeichne Sandkorn mit Helligkeit basierend auf Sub-Pixel Position
function drawGrainWithBrightness(grain: Sand) {
    // Hauptposition (am nächsten zur echten Position)
    let mainX = Math.round(grain.x)
    let mainY = Math.round(grain.y)

    // Zeichne Hauptpixel
    if (mainX >= 0 && mainX <= 4 && mainY >= 0 && mainY <= 4) {
        led.plot(mainX, mainY)
    }

    // Optional: Schwache Nachbarbeleuchtung für noch sanftere Effekte
    let subX = grain.x - mainX
    let subY = grain.y - mainY

    // Sehr schwache Beleuchtung der Nachbarpixel (nur bei großen Abweichungen)
    if (Math.abs(subX) > 0.3) {
        let neighborX = subX > 0 ? mainX + 1 : mainX - 1
        if (neighborX >= 0 && neighborX <= 4) {
            // Verwende plotBrightness falls verfügbar, sonst normales plot
            if (Math.random() < 0.3) {  // 30% Chance für schwache Beleuchtung
                led.plot(neighborX, mainY)
                basic.pause(1)
                led.unplot(neighborX, mainY)
            }
        }
    }

    if (Math.abs(subY) > 0.3) {
        let neighborY = subY > 0 ? mainY + 1 : mainY - 1
        if (neighborY >= 0 && neighborY <= 4) {
            if (Math.random() < 0.3) {
                led.plot(mainX, neighborY)
                basic.pause(1)
                led.unplot(mainX, neighborY)
            }
        }
    }
}

initializeSand()

basic.forever(function () {
    // Sensordaten lesen
    let roll = input.rotation(Rotation.Roll)
    let pitch = input.rotation(Rotation.Pitch)

    // Normalisiere Schwerkraft
    let gravityX = Math.max(-1, Math.min(1, roll / 60))  // Bei 60° volle Schwerkraft
    let gravityY = Math.max(-1, Math.min(1, pitch / 60))

    // Berechne neue Zielpositionen für alle Sandkörner
    for (let i = 0; i < sand.length; i++) {
        // Nur alle paar Frames neue Ziele berechnen (für Performance)
        if (Math.random() < 0.4) {  // 40% Chance pro Frame
            let newTarget = calculateTarget(i, gravityX, gravityY)
            sand[i].targetX = newTarget.x
            sand[i].targetY = newTarget.y
        }

        // Sanfte Bewegung zur Zielposition
        sand[i].x = interpolatePosition(sand[i].x, sand[i].targetX)
        sand[i].y = interpolatePosition(sand[i].y, sand[i].targetY)
    }

    // Zeichne alles
    basic.clearScreen()
    for (let i = 0; i < sand.length; i++) {
        drawGrainWithBrightness(sand[i])
    }

    basic.pause(30)  // Höhere Framerate für sanftere Animation
})
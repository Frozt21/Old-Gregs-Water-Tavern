window.onload = () => {
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    
    // UI DOM Bindings
    const dialogueBox = document.getElementById("dialogue");
    const mapNameDisplay = document.getElementById("mapName");
    const questText = document.getElementById("questText");
    const hpDisplay = document.getElementById("hpValue");
    const maxHpDisplay = document.getElementById("maxHpValue");
    const armDisplay = document.getElementById("armValue");
    const atkDisplay = document.getElementById("atkValue");
    const goldDisplay = document.getElementById("goldValue");
    const weaponDisplay = document.getElementById("weaponName");
    const storyTitle = document.getElementById("storyLineTitle");
    
    const choiceOverlay = document.getElementById("choiceOverlay");
    const choicePrompt = document.getElementById("choicePrompt");
    const choiceOptions = document.getElementById("choiceOptions");
    
    const shopScreen = document.getElementById("shopScreen");
    const shopItemsContainer = document.getElementById("shopItems");
    const shopGoldDisplay = document.getElementById("shopGold");

    // Engine Constants
    const BASE_WIDTH = 512, BASE_HEIGHT = 448, TILE_SIZE = 32;
    let gameActive = false, dialogueActive = false, shopActive = false, choiceActive = false;
    let inventoryActive = false;
    let globalTicks = 0, screenShake = 0, particles = [];
    let inputKeys = {};
    let shopMode = "buy"; // "buy" or "sell"

    // 45 Map Procedural Progression Framework Matrix
    let currentZone = 0; 
    let currentRoomIndex = 0; 
    let roomsFlawlessInZone = 0;

    const zoneMeta = [
        { name: "Neon Wilds", ground: "#031708", wall: "#0f0502", accent: "#00ff66", enemy: "slime" },
        { name: "Magma Waste", ground: "#210400", wall: "#0d0a02", accent: "#ff3300", enemy: "orc" },
        { name: "DeepVoid Chasm", ground: "#080112", wall: "#02040d", accent: "#aa00ff", enemy: "demon" },
        { name: "Imperial Citadel", ground: "#121217", wall: "#22222b", accent: "#00ffff", enemy: "knight" },
        { name: "Chrono Nexus Core", ground: "#000b14", wall: "#081c2d", accent: "#ffffff", enemy: "singularity" }
    ];

    // Character State Models
    let player = {
        x: 4, y: 4, targetX: 4, targetY: 4,
        hp: 100, maxHp: 100, armor: 0, gold: 50, dir: 0, frame: 0,
        animProgress: 0, isMoving: false, speed: 0.15, isAttacking: false, attackTimer: 0,
        origin: "Vanguard Rebel", weaponPower: 15, weaponName: "Rebel Edge",
        inventory: [
            { name: "Rebel Edge", type: "weapon", power: 15, equipped: true },
            { name: "Starter Rags", type: "armor", def: 0, equipped: true },
            { name: "Nano-Heal Stash", type: "heal", def: 0 }
        ]
    };

    // Expanded Origin Framework (6 Unique Classes)
    let customization = {
        originIdx: 0, colorIdx: 0, hairIdx: 0,
        origins: [
            "Vanguard Rebel", 
            "Void Scholar", 
            "Cyber Outcast", 
            "Chrono Sentinel", 
            "Plasma Zealot", 
            "Wasteland Scrapper"
        ],
        descs: [
            "Vanguard Rebel: High starting speed. Begins with an upgraded Rebel Edge (15 ATK).",
            "Void Scholar: Regenerates small vitality buffers when passing zone rooms (+5 HP per room).",
            "Cyber Outcast: Starts with 150 legacy credits (Gold) and receives a permanent 20% shop discount.",
            "Chrono Sentinel: Master of defense. Starts with a Reinforced Core (+4 Base Armor).",
            "Plasma Zealot: Hyper-aggressive build. Trades defense for volatile power (+22 Base ATK).",
            "Wasteland Scrapper: Master of salvage. Receives 50% more gold from defeated hostiles."
        ],
        colors: ["#0066ff", "#ff0055", "#00ff66", "#cc00ff", "#ffaa00", "#00ffff"],
        hairColors: ["#ffcc00", "#552200", "#ff3300", "#00ffff", "#ffffff", "#ff00bb"]
    };

    let shopInventory = [
        { name: "Plasma Sabre", cost: 60, type: "weapon", power: 28 },
        { name: "Hyperion Cleaver", cost: 140, type: "weapon", power: 65 },
        { name: "Vortex Singularity Edge", cost: 300, type: "weapon", power: 140 },
        { name: "Polymer Vest", cost: 40, type: "armor", def: 4 },
        { name: "Exo-Plated Frame", cost: 110, type: "armor", def: 12 },
        { name: "Quantum Aegis Shield", cost: 250, type: "armor", def: 30 },
        { name: "Nano-Heal Stash", cost: 20, type: "heal", def: 0 }
    ];

    let activeMap = null;
    let selectedInvIndex = 0;

    // Initialization Events
    document.getElementById("btnOrigin").onclick = () => {
        customization.originIdx = (customization.originIdx + 1) % customization.origins.length;
        document.getElementById("btnOrigin").textContent = customization.origins[customization.originIdx];
        document.getElementById("originDesc").textContent = customization.descs[customization.originIdx];
    };
    document.getElementById("btnColor").onclick = () => {
        customization.colorIdx = (customization.colorIdx + 1) % customization.colors.length;
        document.getElementById("btnColor").textContent = "Matrix Variant " + customization.colorIdx;
    };
    document.getElementById("btnHair").onclick = () => {
        customization.hairIdx = (customization.hairIdx + 1) % customization.hairColors.length;
        document.getElementById("btnHair").textContent = "Neural Strand " + customization.hairIdx;
    };
    document.getElementById("btnStartGame").onclick = () => {
        player.origin = customization.origins[customization.originIdx];
        
        if (player.origin === "Cyber Outcast") {
            player.gold = 150;
        }
        if (player.origin === "Vanguard Rebel") {
            player.weaponPower = 15;
            player.inventory[0] = { name: "Rebel Edge", type: "weapon", power: 15, equipped: true };
        }
        if (player.origin === "Chrono Sentinel") {
            player.armor = 4;
            player.inventory[1] = { name: "Sentinel Guard Plate", type: "armor", def: 4, equipped: true };
        }
        if (player.origin === "Plasma Zealot") {
            player.weaponPower = 22;
            player.inventory[0] = { name: "Zealot Core-Spark", type: "weapon", power: 22, equipped: true };
        }
        
        document.getElementById("customScreen").classList.add("hidden");
        document.getElementById("gameContainer").classList.remove("hidden");
        
        syncHudData();
        loadProceduralRoom();
        gameActive = true;
    };

    // Keyboard Inputs Interface & Shortcut Processing Engine
    document.addEventListener("keydown", e => {
        const key = e.key.toLowerCase();
        
        if (key === "enter" && !document.getElementById("titleScreen").classList.contains("hidden")) {
            document.getElementById("snesWipe").classList.add("active");
            setTimeout(() => {
                document.getElementById("titleScreen").classList.add("hidden");
                document.getElementById("customScreen").classList.remove("hidden");
            }, 300);
            return;
        }

        // GLOBAL SHORTCUT: Emergency Escape key close override handler
        if (e.key === "Escape") {
            if (shopActive) {
                shopScreen.classList.add("hidden");
                shopActive = false;
                gameActive = true;
            }
            if (inventoryActive) {
                inventoryActive = false;
                gameActive = true;
            }
            if (dialogueActive) {
                dialogueBox.classList.add("hidden");
                dialogueActive = false;
            }
            return;
        }

        // GLOBAL SHORTCUT: Fast contextual healing macro trigger
        if (key === "h" && gameActive) {
            let healIndex = player.inventory.findIndex(item => item.type === "heal");
            if (healIndex !== -1) {
                player.hp = player.maxHp;
                player.inventory.splice(healIndex, 1);
                syncHudData();
                spawnParticles(player.x * 32 + 16, player.y * 32 + 16, "#00ff66", 12);
            }
            return;
        }

        // SHOP TAB KEY SHORTCUTS: 1 to buy, 2 to sell
        if (shopActive) {
            if (key === "1") { window.setShopMode("buy"); return; }
            if (key === "2") { window.setShopMode("sell"); return; }
        }

        if (!gameActive && !inventoryActive) return;

        if (key === "i" && !shopActive && !choiceActive && !dialogueActive) {
            inventoryActive = !inventoryActive;
            gameActive = !inventoryActive;
            selectedInvIndex = 0;
            return;
        }

        if (inventoryActive) {
            if (key === "w" || key === "arrowup") {
                selectedInvIndex = (selectedInvIndex - 1 + player.inventory.length) % player.inventory.length;
            }
            if (key === "s" || key === "arrowdown") {
                selectedInvIndex = (selectedInvIndex + 1) % player.inventory.length;
            }
            if (key === " " || key === "enter") {
                useOrEquipItem(player.inventory[selectedInvIndex]);
            }
            return;
        }

        inputKeys[key] = true;
        if (key === "e" && !choiceActive) handleInteractionLoop();
        if (key === " " && !dialogueActive && !shopActive && !choiceActive && !player.isAttacking) triggerAttack();
    });
    
    document.addEventListener("keyup", e => { inputKeys[e.key.toLowerCase()] = false; });

    function syncHudData() {
        hpDisplay.textContent = Math.floor(player.hp);
        maxHpDisplay.textContent = player.maxHp;
        armDisplay.textContent = player.armor;
        atkDisplay.textContent = player.weaponPower;
        goldDisplay.textContent = player.gold;
        weaponDisplay.textContent = player.weaponName;
        mapNameDisplay.textContent = `${zoneMeta[currentZone].name} - Block [${(currentRoomIndex + 1) + (currentZone * 9)}/45]`;
    }

    function useOrEquipItem(item) {
        if (!item) return;
        if (item.type === "weapon") {
            player.inventory.forEach(i => { if(i.type === "weapon") i.equipped = false; });
            item.equipped = true;
            player.weaponPower = item.power;
            player.weaponName = item.name;
        } else if (item.type === "armor") {
            player.inventory.forEach(i => { if(i.type === "armor") i.equipped = false; });
            item.equipped = true;
            player.armor = item.def;
        } else if (item.type === "heal") {
            player.hp = player.maxHp;
            player.inventory.splice(selectedInvIndex, 1);
            selectedInvIndex = Math.max(0, selectedInvIndex - 1);
        }
        syncHudData();
    }

    function loadProceduralRoom() {
        let meta = zoneMeta[currentZone];
        let isBossLevel = (currentRoomIndex === 8);
        
        let grid = [];
        for (let r = 0; r < 14; r++) {
            let row = [];
            for (let c = 0; c < 16; c++) {
                if ((r === 6 || r === 7) && (c === 0 || c === 15)) {
                    row.push(4); 
                }
                else if (r === 0 || r === 13 || c === 0 || c === 15) {
                    row.push(3); 
                } 
                else if (Math.random() < 0.12 && c > 3 && r > 3) {
                    row.push(3); 
                } 
                else {
                    row.push(0);
                }
            }
            grid.push(row);
        }

        let enemies = [];
        if (isBossLevel) {
            enemies.push({
                id: "OVERLORD_BOSS", x: 8, y: 6, rx: 8*32, ry: 6*32,
                hp: 120 + currentZone * 150, maxHp: 120 + currentZone * 150,
                type: "boss", isAttacking: false, attackTimer: 0, attackDir: 0,
                moveCooldown: 20, flashTimer: 0, color: "#ffffff"
            });
        } else {
            let eCount = 4 + Math.floor(Math.random() * 4);
            for (let i = 0; i < eCount; i++) {
                let rx = Math.floor(Math.random() * 10) + 3;
                let ry = Math.floor(Math.random() * 8) + 3;
                enemies.push({
                    id: `e_${i}`, x: rx, y: ry, rx: rx*32, ry: ry*32,
                    hp: 20 + currentZone * 35, maxHp: 20 + currentZone * 35,
                    type: meta.enemy, isAttacking: false, attackTimer: 0, attackDir: 0,
                    moveCooldown: 30 + Math.random() * 20, flashTimer: 0, color: meta.accent
                });
            }
        }

        let npcs = [];
        if (Math.random() < 0.4 && !isBossLevel) {
            npcs.push({ x: 3, y: 3, type: "merchant", color: "#ffcc00" });
        }

        activeMap = { grid, enemies, npcs, meta };
        player.x = 2; player.y = 6;
        player.targetX = 2; player.targetY = 6;
        player.isMoving = false;
        
        updateNarrativeContext();
        syncHudData();
    }

    function updateNarrativeContext() {
        if (currentRoomIndex === 8) {
            storyTitle.textContent = "CRITICAL NEXUS";
            questText.textContent = `The Supreme Overlord of the ${zoneMeta[currentZone].name} bars the cosmic gate. Destroy them!`;
        } else {
            storyTitle.textContent = `Act ${currentZone + 1} - Path Branch`;
            if (roomsFlawlessInZone >= 3) {
                questText.textContent = "Timeline Status: High Performance. Elite drop yields enhanced across matrix points.";
            } else {
                questText.textContent = "Timeline Status: Standard Drift. Cull enemies to locate extraction nodes.";
            }
        }
    }

    function triggerAttack() {
        player.isAttacking = true;
        player.attackTimer = 8;

        let hX = player.x, hY = player.y;
        if (player.dir === 0) hY++; if (player.dir === 1) hY--;
        if (player.dir === 2) hX--; if (player.dir === 3) hX++;

        activeMap.enemies.forEach(enemy => {
            if (enemy.x === hX && enemy.y === hY) {
                enemy.hp -= player.weaponPower;
                enemy.flashTimer = 5;
                screenShake = 6;
                spawnParticles(enemy.rx + 16, enemy.ry + 16, "#ffffff", 6);

                if (enemy.hp <= 0) {
                    screenShake = 15;
                    
                    let goldReward = 10 + currentZone * 5;
                    if (player.origin === "Wasteland Scrapper") goldReward = Math.floor(goldReward * 1.5);
                    
                    player.gold += goldReward;
                    spawnParticles(enemy.rx + 16, enemy.ry + 16, enemy.color, 15);
                    executeLootDropRoll(enemy.x, enemy.y, enemy.type === "boss");
                }
            }
        });

        let livingBefore = activeMap.enemies.length;
        activeMap.enemies = activeMap.enemies.filter(e => e.hp > 0);
        if (livingBefore > 0 && activeMap.enemies.length === 0) {
            roomsFlawlessInZone++;
            updateNarrativeContext();
        }
        syncHudData();
    }

    function executeLootDropRoll(x, y, isBoss) {
        let chance = Math.random();
        let lootText = "";

        if (isBoss) {
            setTimeout(() => { triggerBranchingChoicePoint(); }, 800);
            return;
        }

        if (chance < 0.25) {
            let pwr = 15 + currentZone * 25 + Math.floor(Math.random() * 10);
            let newItem = { name: `Drop Blade Mk-${pwr}`, type: "weapon", power: pwr, equipped: false };
            player.inventory.push(newItem);
            lootText = `WEAPON ACQUIRED: ${newItem.name} added to Matrix Inventory [I]!`;
        } else if (chance < 0.50) {
            let arm = 3 + currentZone * 6 + Math.floor(Math.random() * 3);
            let newItem = { name: `Scrap Armor Mk-${arm}`, type: "armor", def: arm, equipped: false };
            player.inventory.push(newItem);
            lootText = `ARMOR ACQUIRED: ${newItem.name} sent to Matrix Stash [I]!`;
        }

        if (lootText !== "") {
            dialogueBox.textContent = lootText + " (Press ESC or E to clear)";
            dialogueBox.classList.remove("hidden");
            dialogueActive = true;
        }
    }

    function triggerBranchingChoicePoint() {
        gameActive = false;
        choiceActive = true;
        choiceOverlay.classList.remove("hidden");

        if (roomsFlawlessInZone >= 4) {
            choicePrompt.textContent = "EXCEPTIONAL TIMELINE DETECTED: Choose your cosmic pathway realignment node:";
            choiceOptions.innerHTML = `
                <button class="menu-btn" onclick="window.selectPathChoice(2)">Ascend to Chrono Core (+40 ATK Void Gift)</button>
                <button class="menu-btn" onclick="window.selectPathChoice(1)">Purge next sector with doubled Credit drop modifiers</button>
            `;
        } else {
            choicePrompt.textContent = "SECTOR DESTABILIZED: Choose your recovery tactical system routing:";
            choiceOptions.innerHTML = `
                <button class="menu-btn" onclick="window.selectPathChoice(0)">Absorb remnant sparks to heal and reinforce Armor</button>
                <button class="menu-btn" onclick="window.selectPathChoice(1)">Advance normally to next structural zone level</button>
            `;
        }
    }

    window.selectPathChoice = (type) => {
        choiceOverlay.classList.add("hidden");
        choiceActive = false;
        gameActive = true;

        if (type === 0) { player.hp = player.maxHp; player.armor += 5; }
        if (type === 2) { 
            currentZone = 4; 
            currentRoomIndex = 0; 
            let godBlade = { name: "Matrix Cleaver", type: "weapon", power: 180, equipped: true };
            player.inventory.push(godBlade);
            useOrEquipItem(godBlade);
        } else {
            currentRoomIndex = 0;
            currentZone++;
            if (currentZone >= 5) {
                alert("THE TIMELINE HAS BEEN PURGED PERFECTLY! YOU HAVE WON AQUALIS CHRONICLES!");
                window.location.reload();
                return;
            }
        }
        roomsFlawlessInZone = 0;
        loadProceduralRoom();
    };

    function handleInteractionLoop() {
        if (dialogueActive) { dialogueBox.classList.add("hidden"); dialogueActive = false; return; }
        
        let hX = player.x, hY = player.y;
        if (player.dir === 0) hY++; if (player.dir === 1) hY--;
        if (player.dir === 2) hX--; if (player.dir === 3) hX++;

        let merchant = activeMap.npcs.find(n => n.x === hX && n.y === hY);
        if (merchant) {
            openShopInterface();
        }
    }

    function openShopInterface() {
        shopActive = true;
        gameActive = false;
        shopMode = "buy";
        renderShopRows();
    }

    function renderShopRows() {
        shopGoldDisplay.textContent = player.gold;
        shopScreen.classList.remove("hidden");
        shopItemsContainer.innerHTML = "";

        let tabHeader = document.createElement("div");
        tabHeader.style.display = "flex";
        tabHeader.style.gap = "10px";
        tabHeader.style.marginBottom = "15px";
        tabHeader.innerHTML = `
            <button class="menu-btn" style="background:${shopMode==='buy'?'#ff0055':'#222'}" onclick="window.setShopMode('buy')">BUY ASSETS [1]</button>
            <button class="menu-btn" style="background:${shopMode==='sell'?'#ff0055':'#222'}" onclick="window.setShopMode('sell')">SELL SALVAGE [2]</button>
        `;
        shopItemsContainer.appendChild(tabHeader);

        if (shopMode === "buy") {
            shopInventory.forEach((item, idx) => {
                let row = document.createElement("div");
                row.className = "shop-item-row";
                let cost = player.origin === "Cyber Outcast" ? Math.floor(item.cost * 0.8) : item.cost;
                row.innerHTML = `
                    <span>${item.name} (${item.type === 'weapon' ? 'ATK:'+item.power : item.type==='armor' ? 'DEF:'+item.def : 'Heal'})</span>
                    <button class="menu-btn" onclick="window.buyShopItem(${idx}, ${cost})">Buy [${cost}g]</button>
                `;
                shopItemsContainer.appendChild(row);
            });
        } else {
            let sellableItems = player.inventory.filter(item => !item.equipped);
            
            if(sellableItems.length === 0) {
                let emptyMsg = document.createElement("div");
                emptyMsg.style.color = "#888";
                emptyMsg.style.padding = "10px";
                emptyMsg.textContent = "No scrap items available in stash to sell.";
                shopItemsContainer.appendChild(emptyMsg);
            } else {
                sellableItems.forEach((item) => {
                    let row = document.createElement("div");
                    row.className = "shop-item-row";
                    
                    let sellPrice = 15;
                    if (item.power) sellPrice = Math.floor(item.power * 1.2);
                    if (item.def) sellPrice = Math.floor(item.def * 4);
                    
                    row.innerHTML = `
                        <span>${item.name} (${item.type.toUpperCase()})</span>
                        <button class="menu-btn" onclick="window.sellInventoryItem('${item.name}', ${sellPrice})">Sell [+${sellPrice}g]</button>
                    `;
                    shopItemsContainer.appendChild(row);
                });
            }
        }
    }

    window.setShopMode = (mode) => {
        shopMode = mode;
        renderShopRows();
    };

    window.buyShopItem = (idx, cost) => {
        if (player.gold >= cost) {
            player.gold -= cost;
            let item = shopInventory[idx];
            let boughtItem = { name: item.name, type: item.type, power: item.power, def: item.def, equipped: false };
            player.inventory.push(boughtItem);
            
            syncHudData();
            renderShopRows();
        } else {
            alert("Insufficient credits inside neural matrix stash!");
        }
    };

    window.sellInventoryItem = (itemName, payout) => {
        let index = player.inventory.findIndex(item => item.name === itemName && !item.equipped);
        if (index !== -1) {
            player.inventory.splice(index, 1);
            player.gold += payout;
            syncHudData();
            renderShopRows();
        }
    };

    document.getElementById("btnCloseShop").onclick = () => {
        shopScreen.classList.add("hidden");
        shopActive = false;
        gameActive = true;
    };

    function checkCollision(tX, tY) {
        if (tY >= 0 && tY < activeMap.grid.length && (tX === 0 || tX === 15)) {
            if (activeMap.grid[tY][tX] === 4) return false;
        }
        if (tY < 0 || tY >= activeMap.grid.length || tX < 0 || tX >= activeMap.grid[0].length) return true;
        if (activeMap.grid[tY][tX] === 3) return true;
        if (activeMap.npcs.some(n => n.x === tX && n.y === tY)) return true;
        return false;
    }

    function handleMapTransitions() {
        if (activeMap.grid[player.y][player.x] === 4) {
            if (player.x === 0 || player.x === 15) {
                currentRoomIndex++;
                
                if (player.origin === "Void Scholar") {
                    player.hp = Math.min(player.maxHp, player.hp + 5);
                }

                if (currentRoomIndex > 8) {
                    currentRoomIndex = 8;
                }
                loadProceduralRoom();
            }
        }
    }

    function spawnParticles(x, y, color, count = 8) {
        for (let i = 0; i < count; i++) {
            particles.push({
                x: x, y: y,
                vx: (Math.random() - 0.5) * 6,
                vy: (Math.random() - 0.5) * 6,
                life: 15 + Math.random() * 10,
                color: color
            });
        }
    }

    function drawWeaponPixelArt(x, y, dir, type) {
        if (type.includes("Rebel") || type.includes("Drop Blade Mk-1") || type.includes("Blade Mk-2") || type.includes("Zealot")) {
            ctx.fillStyle = "#bcc4db";
            let cross = "#49516a";
            if (dir === 0) { ctx.fillRect(x + 14, y + 28, 4, 12); ctx.fillStyle = cross; ctx.fillRect(x + 10, y + 26, 12, 2); }
            if (dir === 1) { ctx.fillRect(x + 14, y - 10, 4, 12); ctx.fillStyle = cross; ctx.fillRect(x + 10, y + 2, 12, 2); }
            if (dir === 2) { ctx.fillRect(x - 10, y + 14, 12, 4); ctx.fillStyle = cross; ctx.fillRect(x + 2, y + 10, 2, 12); }
            if (dir === 3) { ctx.fillRect(x + 28, y + 14, 12, 4); ctx.fillStyle = cross; ctx.fillRect(x + 26, y + 10, 2, 12); }
        } 
        else if (type.includes("Plasma") || type.includes("Blade Mk-3") || type.includes("Blade Mk-4")) {
            ctx.fillStyle = "#00ffcc";
            let outer = "#0055ff";
            if (dir === 0) { ctx.fillStyle = outer; ctx.fillRect(x + 13, y + 26, 6, 16); ctx.fillStyle = "#fff"; ctx.fillRect(x + 15, y + 28, 2, 14); }
            if (dir === 1) { ctx.fillStyle = outer; ctx.fillRect(x + 13, y - 12, 6, 16); ctx.fillStyle = "#fff"; ctx.fillRect(x + 15, y - 10, 2, 14); }
            if (dir === 2) { ctx.fillStyle = outer; ctx.fillRect(x - 12, y + 13, 16, 6); ctx.fillStyle = "#fff"; ctx.fillRect(x - 10, y + 15, 14, 2); }
            if (dir === 3) { ctx.fillStyle = outer; ctx.fillRect(x + 26, y + 13, 16, 6); ctx.fillStyle = "#fff"; ctx.fillRect(x + 28, y + 15, 14, 2); }
        } 
        else if (type.includes("Hyperion") || type.includes("Blade Mk-5") || type.includes("Blade Mk-6")) {
            ctx.fillStyle = "#ffaa00";
            let shaft = "#63390f";
            if (dir === 0) { ctx.fillStyle = shaft; ctx.fillRect(x + 15, y + 24, 2, 16); ctx.fillStyle = "#ff5500"; ctx.fillRect(x + 8, y + 30, 16, 4); ctx.fillStyle = "#ffaa00"; ctx.fillRect(x + 6, y + 32, 4, 4); ctx.fillRect(x + 22, y + 32, 4, 4); }
            if (dir === 1) { ctx.fillStyle = shaft; ctx.fillRect(x + 15, y - 10, 2, 16); ctx.fillStyle = "#ff5500"; ctx.fillRect(x + 8, y - 6, 16, 4); ctx.fillStyle = "#ffaa00"; ctx.fillRect(x + 6, y - 8, 4, 4); ctx.fillRect(x + 22, y - 8, 4, 4); }
            if (dir === 2) { ctx.fillStyle = shaft; ctx.fillRect(x - 10, y + 15, 16, 2); ctx.fillStyle = "#ff5500"; ctx.fillRect(x - 6, y + 8, 4, 16); ctx.fillStyle = "#ffaa00"; ctx.fillRect(x - 8, y + 6, 4, 4); ctx.fillRect(x - 8, y + 22, 4, 4); }
            if (dir === 3) { ctx.fillStyle = shaft; ctx.fillRect(x + 24, y + 15, 16, 2); ctx.fillStyle = "#ff5500"; ctx.fillRect(x + 28, y + 8, 4, 16); ctx.fillStyle = "#ffaa00"; ctx.fillRect(x + 32, y + 6, 4, 4); ctx.fillRect(x + 32, y + 22, 4, 4); }
        } 
        else {
            ctx.fillStyle = "#aa00ff";
            let cosmic = "#ff00aa";
            if (dir === 0) { ctx.fillRect(x + 14, y + 26, 4, 20); ctx.fillStyle = cosmic; ctx.fillRect(x + 4, y + 38, 24, 4); }
            if (dir === 1) { ctx.fillRect(x + 14, y - 16, 4, 20); ctx.fillStyle = cosmic; ctx.fillRect(x + 4, y - 14, 24, 4); }
            if (dir === 2) { ctx.fillRect(x - 16, y + 14, 20, 4); ctx.fillStyle = cosmic; ctx.fillRect(x - 14, y + 4, 4, 24); }
            if (dir === 3) { ctx.fillRect(x + 26, y + 14, 20, 4); ctx.fillStyle = cosmic; ctx.fillRect(x + 36, y + 4, 4, 24); }
        }
    }

    function mainLoop() {
        if (gameActive) {
            globalTicks++;
            updatePlayer();
            updateEnemies();
            updateParticles();
        }
        render();
        requestAnimationFrame(mainLoop);
    }

    function updatePlayer() {
        if (player.isAttacking) {
            player.attackTimer--;
            if (player.attackTimer <= 0) player.isAttacking = false;
        }
        if (!player.isMoving && !player.isAttacking) {
            let nX = player.x, nY = player.y, moving = false;
            if (inputKeys["w"]) { nY--; player.dir = 1; moving = true; }
            else if (inputKeys["s"]) { nY++; player.dir = 0; moving = true; }
            else if (inputKeys["a"]) { nX--; player.dir = 2; moving = true; }
            else if (inputKeys["d"]) { nX++; player.dir = 3; moving = true; }

            if (moving && !dialogueActive && !checkCollision(nX, nY)) {
                player.targetX = nX; player.targetY = nY; player.isMoving = true; player.animProgress = 0;
            }
        }
        if (player.isMoving) {
            player.animProgress += player.speed;
            player.frame = player.animProgress < 0.5 ? 1 : 2;
            if (player.animProgress >= 1) {
                player.x = player.targetX; player.y = player.targetY;
                player.isMoving = false; player.frame = 0;
                handleMapTransitions();
            }
        }
    }

    function updateEnemies() {
        activeMap.enemies.forEach(enemy => {
            enemy.rx += (enemy.x * TILE_SIZE - enemy.rx) * 0.1;
            enemy.ry += (enemy.y * TILE_SIZE - enemy.ry) * 0.1;

            if (enemy.flashTimer > 0) enemy.flashTimer--;
            if (enemy.attackTimer > 0) {
                enemy.attackTimer--;
                if (enemy.attackTimer === 0) enemy.isAttacking = false;
            }

            if (enemy.moveCooldown > 0) {
                enemy.moveCooldown--;
            } else {
                enemy.moveCooldown = enemy.type === "boss" ? 22 : 40;

                let diffX = player.x - enemy.x;
                let diffY = player.y - enemy.y;
                let dist = Math.abs(diffX) + Math.abs(diffY);

                if (dist === 1 && !enemy.isAttacking) {
                    enemy.isAttacking = true;
                    enemy.attackTimer = 12;
                    screenShake = 8;
                    spawnParticles(player.x * 32 + 16, player.y * 32 + 16, "#ff0055", 5);

                    if (diffY === 1) enemy.attackDir = 0;
                    if (diffY === -1) enemy.attackDir = 1;
                    if (diffX === -1) enemy.attackDir = 2;
                    if (diffX === 1) enemy.attackDir = 3;

                    let rawDmg = 12 + currentZone * 10;
                    let mitigation = player.armor;
                    let finalDmg = Math.max(2, rawDmg - mitigation);

                    player.hp -= finalDmg;
                    if (player.hp < 0) player.hp = 0;
                    syncHudData();

                    if (player.hp === 0) {
                        alert("CRITICAL CORE FAILURE: Reverting nodes to safe structural coordinates.");
                        player.hp = player.maxHp;
                        currentRoomIndex = 0;
                        loadProceduralRoom();
                    }
                } else if (dist > 1 && dist < 8) {
                    let nX = enemy.x + (diffX > 0 ? 1 : diffX < 0 ? -1 : 0);
                    let nY = enemy.y + (diffY > 0 ? 1 : diffY < 0 ? -1 : 0);
                    if (!checkCollision(nX, nY) && !(player.x === nX && player.y === nY)) {
                        enemy.x = nX; enemy.y = nY;
                    }
                }
            }
        });
    }

    function updateParticles() {
        particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life--; });
        particles = particles.filter(p => p.life > 0);
    }

    function render() {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        if (!activeMap) return;

        ctx.save();
        let scale = Math.min(canvas.width / BASE_WIDTH, canvas.height / BASE_HEIGHT);
        ctx.translate((canvas.width - BASE_WIDTH * scale) / 2, (canvas.height - BASE_HEIGHT * scale) / 2);
        ctx.scale(scale, scale);

        if (screenShake > 0) {
            ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
            screenShake *= 0.85; if (screenShake < 0.5) screenShake = 0;
        }

        for (let r = 0; r < activeMap.grid.length; r++) {
            for (let c = 0; c < activeMap.grid[r].length; c++) {
                let tile = activeMap.grid[r][c];
                ctx.fillStyle = tile === 3 ? activeMap.meta.wall : tile === 4 ? "#ffaa00" : activeMap.meta.ground;
                ctx.fillRect(c * TILE_SIZE, r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
            }
        }

        activeMap.npcs.forEach(n => {
            ctx.fillStyle = n.color; ctx.fillRect(n.x*TILE_SIZE+4, n.y*TILE_SIZE+4, 24, 24);
            ctx.fillStyle = "#fff"; ctx.font = "6px sans-serif"; ctx.fillText("SHOP [E]", n.x*TILE_SIZE+2, n.y*TILE_SIZE-2);
        });

        activeMap.enemies.forEach(e => {
            if (e.flashTimer > 0) { ctx.fillStyle = "#fff"; ctx.fillRect(e.rx, e.ry, TILE_SIZE, TILE_SIZE); return; }

            if (e.type === "boss") {
                ctx.fillStyle = "#ff0055"; ctx.fillRect(e.rx - 4, e.ry - 4, 40, 40);
                ctx.fillStyle = "#6a00ff"; ctx.fillRect(e.rx + 4, e.ry - 12, 8, 8); ctx.fillRect(e.rx + 20, e.ry - 12, 8, 8);
                ctx.fillStyle = "#00ffff"; ctx.fillRect(e.rx + 12, e.ry + 10, 8, 12);
            } else if (e.type === "slime") {
                ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(e.rx + 16, e.ry + 22, 10, 0, Math.PI, true); ctx.fill();
                ctx.fillStyle = "#000"; ctx.fillRect(e.rx + 11, e.ry + 16, 2, 2); ctx.fillRect(e.rx + 19, e.ry + 16, 2, 2);
            } else if (e.type === "orc") {
                ctx.fillStyle = "#385e38"; ctx.fillRect(e.rx + 4, e.ry + 4, 24, 26);
                ctx.fillStyle = "#fff"; ctx.fillRect(e.rx + 2, e.ry, 4, 6); ctx.fillRect(e.rx + 26, e.ry, 4, 6); 
                ctx.fillStyle = "#ff3300"; ctx.fillRect(e.rx + 8, e.ry + 10, 4, 4); ctx.fillRect(e.rx + 20, e.ry + 10, 4, 4);
            } else if (e.type === "demon") {
                ctx.fillStyle = "#4a0e17"; ctx.fillRect(e.rx + 6, e.ry + 4, 20, 24);
                ctx.fillStyle = "#aa00ff"; ctx.fillRect(e.rx, e.ry + 8, 6, 12); ctx.fillRect(e.rx + 26, e.ry + 8, 6, 12); 
                ctx.fillStyle = "#ffea00"; ctx.fillRect(e.rx + 10, e.ry + 10, 3, 3); ctx.fillRect(e.rx + 19, e.ry + 10, 3, 3);
            } else if (e.type === "knight") {
                ctx.fillStyle = "#8a95a5"; ctx.fillRect(e.rx + 4, e.ry + 2, 24, 28);
                ctx.fillStyle = "#00ffff"; ctx.fillRect(e.rx + 6, e.ry + 8, 20, 4); 
            } else {
                ctx.fillStyle = "#ffffff"; ctx.fillRect(e.rx + 10, e.ry + 10, 12, 12);
                ctx.strokeStyle = "#00e1ff"; ctx.lineWidth = 2; ctx.strokeRect(e.rx + 4, e.ry + 4, 24, 24);
            }

            if (e.isAttacking) {
                ctx.fillStyle = "#ff0055";
                if (e.attackDir === 0) ctx.fillRect(e.rx, e.ry + TILE_SIZE, TILE_SIZE, 6);
                if (e.attackDir === 1) ctx.fillRect(e.rx, e.ry - 6, TILE_SIZE, 6);
                if (e.attackDir === 2) ctx.fillRect(e.rx - 6, e.ry, 6, TILE_SIZE);
                if (e.attackDir === 3) ctx.fillRect(e.rx + TILE_SIZE, e.ry, 6, TILE_SIZE);
            }

            ctx.fillStyle = "#222"; ctx.fillRect(e.rx, e.ry - 6, TILE_SIZE, 3);
            ctx.fillStyle = "#ff0055"; ctx.fillRect(e.rx, e.ry - 6, (e.hp / e.maxHp) * TILE_SIZE, 3);
        });

        let px = player.isMoving ? (player.x + (player.targetX - player.x) * player.animProgress) * TILE_SIZE : player.x * TILE_SIZE;
        let py = player.isMoving ? (player.y + (player.targetY - player.y) * player.animProgress) * TILE_SIZE : player.y * TILE_SIZE;
        
        if (player.origin === "Vanguard Rebel" || player.origin === "Plasma Zealot") {
            ctx.fillStyle = customization.colors[customization.colorIdx]; ctx.fillRect(px + 6, py + 10, 20, 20);
            ctx.fillStyle = "#3a3a3a"; ctx.fillRect(px + 2, py + 10, 4, 8); ctx.fillRect(px + 26, py + 10, 4, 8); 
        } else if (player.origin === "Void Scholar" || player.origin === "Chrono Sentinel") {
            ctx.fillStyle = customization.colors[customization.colorIdx]; ctx.fillRect(px + 4, py + 8, 24, 24);
            ctx.fillStyle = "#1a0033"; ctx.fillRect(px + 8, py + 12, 16, 20); 
        } else {
            ctx.fillStyle = customization.colors[customization.colorIdx]; ctx.fillRect(px + 6, py + 10, 20, 20);
            ctx.fillStyle = "#00ffcc"; ctx.fillRect(px + 3, py + 14, 3, 12); 
        }

        if (player.armor >= 30) {
            ctx.fillStyle = "#ffcc00"; ctx.fillRect(px + 4, py + 12, 24, 16);
            ctx.fillStyle = "#aa00ff"; ctx.fillRect(px + 8, py + 14, 16, 12);
            ctx.fillStyle = "#ffffff"; ctx.fillRect(px + 14, py + 16, 4, 6);
        } else if (player.armor >= 12) {
            ctx.fillStyle = "#717e91"; ctx.fillRect(px + 5, py + 11, 22, 18);
            ctx.fillStyle = "#ff0055"; ctx.fillRect(px + 9, py + 15, 3, 3); ctx.fillRect(px + 20, py + 15, 3, 3); 
        } else if (player.armor >= 3) {
            ctx.fillStyle = "#1e4620"; ctx.fillRect(px + 6, py + 12, 20, 16);
            ctx.fillStyle = "#839c43"; ctx.fillRect(px + 8, py + 12, 4, 16); ctx.fillRect(px + 20, py + 12, 4, 16);
        }

        ctx.fillStyle = "#f0c090"; ctx.fillRect(px + 10, py + 2, 12, 8);
        ctx.fillStyle = customization.hairColors[customization.hairIdx]; ctx.fillRect(px + 8, py, 16, 4);

        if (player.isAttacking) {
            drawWeaponPixelArt(px, py, player.dir, player.weaponName);
        }

        particles.forEach(p => { ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 3, 3); });

        if (inventoryActive) {
            ctx.fillStyle = "rgba(4, 6, 14, 0.96)";
            ctx.fillRect(32, 32, BASE_WIDTH - 64, BASE_HEIGHT - 64);
            ctx.strokeStyle = "#ff0055"; ctx.lineWidth = 4;
            ctx.strokeRect(32, 32, BASE_WIDTH - 64, BASE_HEIGHT - 64);

            ctx.fillStyle = "#fff"; ctx.font = "12px 'Press Start 2P'";
            ctx.fillText("MATRIX INVENTORY", 50, 65);
            ctx.font = "7px 'Press Start 2P'";
            ctx.fillStyle = "#88eeff";
            ctx.fillText("W/S: Navigate | SPACE/ENTER: Equip | ESC: Close Menu", 50, 85);
            
            ctx.beginPath(); ctx.moveTo(50, 95); ctx.lineTo(BASE_WIDTH - 50, 95); ctx.strokeStyle = "#333"; ctx.stroke();

            let startY = 120;
            player.inventory.forEach((item, index) => {
                if (index === selectedInvIndex) {
                    ctx.fillStyle = "#ffaa00";
                    ctx.fillText("> ", 55, startY + (index * 22));
                } else {
                    ctx.fillStyle = "#ffffff";
                }

                let details = item.type === "weapon" ? `(ATK: +${item.power})` : item.type === "armor" ? `(DR: +${item.def})` : "(Heal Pot)";
                let status = item.equipped ? " [EQUIPPED]" : "";
                ctx.fillText(`${item.name} ${details}${status}`, 75, startY + (index * 22));
            });
        }

        ctx.restore();
    }

    function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
    window.addEventListener('resize', resizeCanvas); resizeCanvas();

    mainLoop();
};
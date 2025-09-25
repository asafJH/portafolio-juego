document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');

    // Elementos del DOM
    const scoreEl = document.getElementById('score');
    const levelEl = document.getElementById('level');
    const highScoreEl = document.getElementById('highScore');
    const gameOverEl = document.getElementById('game-over');
    const finalScoreEl = document.getElementById('finalScore');
    const playerNameInput = document.getElementById('playerName');
    const saveScoreBtn = document.getElementById('saveScoreBtn');
    const restartBtn = document.getElementById('restartBtn');
    const leaderboardList = document.getElementById('leaderboard-list');

    const DEBUG_MODE = false;

    // --- CAMBIO: Carga de imágenes con temática de playa ---
    const sharkImg = new Image();
    sharkImg.src = "tibuoncin.png"; 

    const obstacleImg = new Image();
    obstacleImg.src = "camastro.png"; // El obstáculo será el camastro

    const backgroundImg = new Image();
    backgroundImg.src = "playa.jpg";

    let assetsLoaded = 0;
    const totalAssets = 3;

    function assetLoaded() {
        assetsLoaded++;
        if (assetsLoaded === totalAssets) {
            init();
        }
    }

    // Asignar manejadores de eventos a las nuevas variables
    sharkImg.onload = assetLoaded;
    obstacleImg.onload = assetLoaded;
    backgroundImg.onload = assetLoaded;

    // CAMBIO: Mensajes de error corregidos para una mejor depuración
    sharkImg.onerror = () => { console.error('Error al cargar "tiburon.jpg"'); assetLoaded(); };
    obstacleImg.onerror = () => { console.error('Error al cargar "cama.jpg"'); assetLoaded(); };
    backgroundImg.onerror = () => { console.error('Error al cargar "playa.jpg"'); assetLoaded(); };

    // Configuración del juego
    let player, gravity, obstacles, gameSpeed, score, level, highScore, isGameOver;

    // Jugador (Tiburón)
    class Player {
        constructor(x, y, width, height) {
            this.x = x;
            this.y = y;
            this.width = width;
            this.height = height;
            this.hitboxWidth = width - 45;
            this.hitboxHeight = height - 30;
            this.dy = 0;
            this.jumpForce = 16;
            this.isGrounded = false;
        }

        draw() {
            // CAMBIO: Dibuja la imagen del tiburón
            ctx.drawImage(sharkImg, this.x, this.y, this.width, this.height);
            if (DEBUG_MODE) {
                ctx.strokeStyle = 'red';
                const playerHitboxX = this.x + (this.width - this.hitboxWidth) / 2;
                const playerHitboxY = this.y + (this.height - this.hitboxHeight) / 2;
                ctx.strokeRect(playerHitboxX, playerHitboxY, this.hitboxWidth, this.hitboxHeight);
            }
        }

        jump() {
            if (this.isGrounded) {
                this.dy = -this.jumpForce;
                this.isGrounded = false;
            }
        }

        update() {
            this.y += this.dy;
            if (this.y + this.height < canvas.height) {
                this.dy += gravity;
            } else {
                this.dy = 0;
                this.isGrounded = true;
                this.y = canvas.height - this.height;
            }
            this.draw();
        }
    }

    // Obstáculos (Camastros)
    class Obstacle {
        constructor(x, y, width, height) {
            this.x = x;
            this.y = y;
            this.visualWidth = width;
            this.visualHeight = height;
            this.hitboxWidth = width - 50;
            this.hitboxHeight = height - 55;
        }

        draw() {
            // CAMBIO: Dibuja la imagen del obstáculo (camastro)
            ctx.drawImage(obstacleImg, this.x, this.y, this.visualWidth, this.visualHeight);
            if (DEBUG_MODE) {
                ctx.strokeStyle = 'blue';
                const obstacleHitboxX = this.x + (this.visualWidth - this.hitboxWidth) / 2;
                const obstacleHitboxY = this.y + (this.visualHeight - this.hitboxHeight) / 2;
                ctx.strokeRect(obstacleHitboxX, obstacleHitboxY, this.hitboxWidth, this.hitboxHeight);
            }
        }

        update() {
            this.x -= gameSpeed;
            this.draw();
        }
    }

    let backgroundX = 0;

    function init() {
        player = new Player(50, canvas.height - 90, 90, 90);
        gravity = 0.8;
        obstacles = [];
        gameSpeed = 5;
        score = 0;
        level = 1;
        isGameOver = false;
        highScore = localStorage.getItem('runnerHighScore') || 0;
        highScoreEl.textContent = highScore;
        gameOverEl.classList.add('hidden');
        saveScoreBtn.disabled = false;
        spawnObstacle();
        updateGame();
        updateLeaderboard();
    }
    
    let spawnTimer = 0;
    function spawnObstacle() {
        if (isGameOver) return;
        const obstacleHeight = 80;
        const obstacleWidth = 80;
        const obstacle = new Obstacle(canvas.width, canvas.height - obstacleHeight, obstacleWidth, obstacleHeight);
        obstacles.push(obstacle);
    }
    
    function updateGame() {
        if (isGameOver) return;
        requestAnimationFrame(updateGame);
        
        backgroundX -= gameSpeed * 0.2;
        if (backgroundX <= -backgroundImg.width) {
            backgroundX = 0;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(backgroundImg, backgroundX, 0, canvas.width, canvas.height);
        ctx.drawImage(backgroundImg, backgroundX + canvas.width, 0, canvas.width, canvas.height);

        spawnTimer++;
        if (spawnTimer > 120 - (gameSpeed * 5)) {
            spawnObstacle();
            spawnTimer = 0;
        }

        for (let i = obstacles.length - 1; i >= 0; i--) {
            let o = obstacles[i];
            o.update();
            if (o.x + o.visualWidth < 0) {
                obstacles.splice(i, 1);
            }
            
            const obstacleHitboxX = o.x + (o.visualWidth - o.hitboxWidth) / 2;
            const obstacleHitboxY = o.y + (o.visualHeight - o.hitboxHeight) / 2;
            const playerHitboxX = player.x + (player.width - player.hitboxWidth) / 2;
            const playerHitboxY = player.y + (player.height - player.hitboxHeight) / 2;

            if (playerHitboxX < obstacleHitboxX + o.hitboxWidth &&
                playerHitboxX + player.hitboxWidth > obstacleHitboxX &&
                playerHitboxY < obstacleHitboxY + o.hitboxHeight &&
                playerHitboxY + player.hitboxHeight > obstacleHitboxY) {
                endGame();
            }
        }
        
        player.update();
        score++;
        scoreEl.textContent = score;
        if (score > 0 && score % 500 === 0) {
            level++;
            levelEl.textContent = level;
            gameSpeed += 0.5;
        }
    }

    function endGame() {
        isGameOver = true;
        gameOverEl.classList.remove('hidden');
        finalScoreEl.textContent = score;
        if (score > highScore) {
            highScore = score;
            highScoreEl.textContent = highScore;
            localStorage.setItem('runnerHighScore', highScore);
        }
    }
    
    document.addEventListener('keydown', (e) => {
        if (!isGameOver && (e.code === 'Space' || e.code === 'ArrowUp')) {
            e.preventDefault();
            player.jump();
        }
    });
    
    restartBtn.addEventListener('click', init);
    saveScoreBtn.addEventListener('click', saveScore);

    const API_URL = 'http://localhost:3000/scores';
    async function saveScore() {
        const playerName = playerNameInput.value.trim();
        if (!playerName) {
            alert('Por favor, ingresa tu nombre.');
            return;
        }
        const scoreData = { name: playerName, score, level };
        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(scoreData),
            });
            if (!response.ok) throw new Error('El servidor no responde.');
            updateLeaderboard();
        } catch (error) {
            console.warn('Servidor no disponible. Guardando en localStorage.');
            saveScoreLocally(scoreData);
            updateLeaderboard();
        }
        playerNameInput.value = '';
        saveScoreBtn.disabled = true;
    }

    function saveScoreLocally(scoreData) {
        let localScores = JSON.parse(localStorage.getItem('runnerLocalScores')) || [];
        localScores.push(scoreData);
        localStorage.setItem('runnerLocalScores', JSON.stringify(localScores));
    }
    
    async function updateLeaderboard() {
        leaderboardList.innerHTML = '<li>Cargando...</li>';
        let scores = [];
        try {
            const response = await fetch(API_URL);
            if (!response.ok) throw new Error('Error de red');
            scores = await response.json();
        } catch (error) {
            console.warn('No se pudo conectar al servidor. Usando datos locales.');
            scores = JSON.parse(localStorage.getItem('runnerLocalScores')) || [];
        }
        
        leaderboardList.innerHTML = '';
        scores.sort((a, b) => b.score - a.score)
              .slice(0, 10)
              .forEach(s => {
                  const li = document.createElement('li');
                  // CORRECCIÓN: Se usan comillas invertidas (`) para que funcionen las variables.
                  li.innerHTML = `<span>${s.name}</span> <span>${s.score} (Nivel ${s.level})</span>`;
                  leaderboardList.appendChild(li);
              });
    }
});
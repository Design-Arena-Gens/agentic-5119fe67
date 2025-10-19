const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const GRAVITY = 0.6;
const JUMP_STRENGTH = -12;
const MOVE_SPEED = 5;
const ENEMY_SPEED = 2;

let gameState = {
    coins: 0,
    lives: 3,
    score: 0,
    gameOver: false,
    won: false
};

let keys = {
    left: false,
    right: false,
    up: false,
    space: false
};

class Mario {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 32;
        this.height = 32;
        this.velocityX = 0;
        this.velocityY = 0;
        this.onGround = false;
        this.direction = 1;
        this.invincible = false;
        this.invincibleTimer = 0;
    }
    
    update() {
        if (keys.left) {
            this.velocityX = -MOVE_SPEED;
            this.direction = -1;
        } else if (keys.right) {
            this.velocityX = MOVE_SPEED;
            this.direction = 1;
        } else {
            this.velocityX = 0;
        }
        
        if ((keys.up || keys.space) && this.onGround) {
            this.velocityY = JUMP_STRENGTH;
            this.onGround = false;
        }
        
        this.velocityY += GRAVITY;
        
        this.x += this.velocityX;
        this.y += this.velocityY;
        
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > canvas.width) this.x = canvas.width - this.width;
        
        if (this.y > canvas.height) {
            this.die();
        }
        
        this.onGround = false;
        
        if (this.invincible) {
            this.invincibleTimer--;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }
    }
    
    draw() {
        if (this.invincible && Math.floor(this.invincibleTimer / 5) % 2 === 0) {
            return;
        }
        
        ctx.fillStyle = '#e52521';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        ctx.fillStyle = '#8b4513';
        ctx.fillRect(this.x + 8, this.y + 4, 16, 8);
        
        ctx.fillStyle = '#ffd1a3';
        ctx.fillRect(this.x + 8, this.y + 12, 16, 12);
        
        ctx.fillStyle = '#0000ff';
        ctx.fillRect(this.x + 4, this.y + 24, 24, 8);
        
        ctx.fillStyle = '#000';
        if (this.direction === 1) {
            ctx.fillRect(this.x + 18, this.y + 8, 4, 4);
        } else {
            ctx.fillRect(this.x + 10, this.y + 8, 4, 4);
        }
    }
    
    die() {
        if (this.invincible) return;
        
        gameState.lives--;
        updateUI();
        
        if (gameState.lives <= 0) {
            endGame(false);
        } else {
            this.x = 50;
            this.y = 100;
            this.velocityX = 0;
            this.velocityY = 0;
            this.invincible = true;
            this.invincibleTimer = 120;
        }
    }
    
    checkCollision(obj) {
        return this.x < obj.x + obj.width &&
               this.x + this.width > obj.x &&
               this.y < obj.y + obj.height &&
               this.y + this.height > obj.y;
    }
}

class Platform {
    constructor(x, y, width, height, type = 'ground') {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
    }
    
    draw() {
        if (this.type === 'ground') {
            ctx.fillStyle = '#8b4513';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            
            ctx.fillStyle = '#654321';
            for (let i = 0; i < this.width; i += 20) {
                for (let j = 0; j < this.height; j += 20) {
                    ctx.fillRect(this.x + i, this.y + j, 18, 18);
                }
            }
        } else if (this.type === 'brick') {
            ctx.fillStyle = '#c84c09';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            
            ctx.fillStyle = '#a03c00';
            for (let i = 0; i < this.width; i += 16) {
                ctx.fillRect(this.x + i, this.y, 14, this.height);
            }
        } else if (this.type === 'question') {
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            
            ctx.fillStyle = '#ff8c00';
            ctx.font = 'bold 24px Arial';
            ctx.fillText('?', this.x + 8, this.y + 28);
        }
    }
}

class Coin {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 20;
        this.height = 20;
        this.collected = false;
        this.rotation = 0;
    }
    
    update() {
        this.rotation += 0.1;
    }
    
    draw() {
        if (this.collected) return;
        
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        ctx.rotate(this.rotation);
        
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ff8c00';
        ctx.font = 'bold 12px Arial';
        ctx.fillText('$', -4, 4);
        
        ctx.restore();
    }
}

class Enemy {
    constructor(x, y, type = 'goomba') {
        this.x = x;
        this.y = y;
        this.width = 32;
        this.height = 32;
        this.velocityX = -ENEMY_SPEED;
        this.type = type;
        this.dead = false;
    }
    
    update() {
        if (this.dead) return;
        
        this.x += this.velocityX;
        
        if (this.x < 0 || this.x + this.width > canvas.width) {
            this.velocityX *= -1;
        }
    }
    
    draw() {
        if (this.dead) return;
        
        if (this.type === 'goomba') {
            ctx.fillStyle = '#8b4513';
            ctx.fillRect(this.x, this.y + 16, this.width, 16);
            
            ctx.fillStyle = '#654321';
            ctx.fillRect(this.x + 4, this.y, 24, 20);
            
            ctx.fillStyle = '#000';
            ctx.fillRect(this.x + 8, this.y + 6, 6, 6);
            ctx.fillRect(this.x + 18, this.y + 6, 6, 6);
        }
    }
}

class Flag {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 200;
    }
    
    draw() {
        ctx.fillStyle = '#000';
        ctx.fillRect(this.x + 15, this.y, 4, this.height);
        
        ctx.fillStyle = '#00ff00';
        ctx.beginPath();
        ctx.moveTo(this.x + 19, this.y);
        ctx.lineTo(this.x + 39, this.y + 15);
        ctx.lineTo(this.x + 19, this.y + 30);
        ctx.closePath();
        ctx.fill();
    }
}

let mario = new Mario(50, 100);
let platforms = [];
let coins = [];
let enemies = [];
let flag = null;

function initGame() {
    mario = new Mario(50, 100);
    
    platforms = [
        new Platform(0, 550, 200, 50, 'ground'),
        new Platform(250, 550, 150, 50, 'ground'),
        new Platform(450, 550, 350, 50, 'ground'),
        
        new Platform(150, 450, 100, 20, 'brick'),
        new Platform(300, 400, 100, 20, 'brick'),
        new Platform(450, 350, 100, 20, 'brick'),
        new Platform(600, 300, 100, 20, 'brick'),
        
        new Platform(200, 300, 40, 40, 'question'),
        new Platform(350, 250, 40, 40, 'question'),
        new Platform(500, 200, 40, 40, 'question'),
    ];
    
    coins = [
        new Coin(180, 420),
        new Coin(330, 370),
        new Coin(480, 320),
        new Coin(630, 270),
        new Coin(400, 500),
        new Coin(500, 500),
        new Coin(600, 500),
        new Coin(700, 500),
    ];
    
    enemies = [
        new Enemy(300, 518),
        new Enemy(500, 518),
        new Enemy(650, 518),
    ];
    
    flag = new Flag(750, 350);
    
    gameState = {
        coins: 0,
        lives: 3,
        score: 0,
        gameOver: false,
        won: false
    };
    
    updateUI();
}

function updateUI() {
    document.getElementById('coins').textContent = gameState.coins;
    document.getElementById('lives').textContent = gameState.lives;
    document.getElementById('score').textContent = gameState.score;
}

function endGame(won) {
    gameState.gameOver = true;
    gameState.won = won;
    
    const gameOverDiv = document.getElementById('gameOver');
    const title = document.getElementById('gameOverTitle');
    const message = document.getElementById('gameOverMessage');
    
    if (won) {
        gameOverDiv.classList.add('win');
        title.textContent = 'YOU WIN!';
        message.textContent = `Final Score: ${gameState.score}`;
    } else {
        gameOverDiv.classList.remove('win');
        title.textContent = 'GAME OVER';
        message.textContent = `Score: ${gameState.score}`;
    }
    
    gameOverDiv.style.display = 'block';
}

function restartGame() {
    document.getElementById('gameOver').style.display = 'none';
    initGame();
}

function checkPlatformCollisions() {
    platforms.forEach(platform => {
        if (mario.checkCollision(platform)) {
            if (mario.velocityY > 0 && mario.y + mario.height - mario.velocityY <= platform.y) {
                mario.y = platform.y - mario.height;
                mario.velocityY = 0;
                mario.onGround = true;
            } else if (mario.velocityY < 0 && mario.y - mario.velocityY >= platform.y + platform.height) {
                mario.y = platform.y + platform.height;
                mario.velocityY = 0;
            }
        }
    });
}

function checkCoinCollisions() {
    coins.forEach(coin => {
        if (!coin.collected && mario.checkCollision(coin)) {
            coin.collected = true;
            gameState.coins++;
            gameState.score += 100;
            updateUI();
        }
    });
}

function checkEnemyCollisions() {
    enemies.forEach(enemy => {
        if (!enemy.dead && mario.checkCollision(enemy)) {
            if (mario.velocityY > 0 && mario.y + mario.height - 10 < enemy.y) {
                enemy.dead = true;
                mario.velocityY = JUMP_STRENGTH / 2;
                gameState.score += 200;
                updateUI();
            } else {
                mario.die();
            }
        }
    });
}

function checkFlagCollision() {
    if (mario.checkCollision(flag)) {
        gameState.score += 1000;
        updateUI();
        endGame(true);
    }
}

function gameLoop() {
    if (gameState.gameOver) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    ctx.fillStyle = '#5c94fc';
    ctx.fillRect(0, 0, canvas.width, canvas.height * 0.7);
    
    ctx.fillStyle = '#87ceeb';
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(100 + i * 150, 80 + (i % 2) * 40, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(130 + i * 150, 80 + (i % 2) * 40, 30, 0, Math.PI * 2);
        ctx.fill();
    }
    
    mario.update();
    checkPlatformCollisions();
    checkCoinCollisions();
    checkEnemyCollisions();
    checkFlagCollision();
    
    platforms.forEach(platform => platform.draw());
    
    coins.forEach(coin => {
        coin.update();
        coin.draw();
    });
    
    enemies.forEach(enemy => {
        enemy.update();
        enemy.draw();
    });
    
    flag.draw();
    mario.draw();
    
    requestAnimationFrame(gameLoop);
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'ArrowRight') keys.right = true;
    if (e.key === 'ArrowUp') keys.up = true;
    if (e.key === ' ') {
        keys.space = true;
        e.preventDefault();
    }
    if (e.key === 'r' || e.key === 'R') {
        restartGame();
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
    if (e.key === 'ArrowUp') keys.up = false;
    if (e.key === ' ') keys.space = false;
});

initGame();
gameLoop();

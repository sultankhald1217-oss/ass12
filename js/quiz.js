import Question from "./question.js";

const API_URL = "https://opentdb.com/api.php";
const QUESTION_TIME = 15;
const LEADERBOARD_KEY = "quizmaster_leaderboard";
const LEADERBOARD_SIZE = 5;

export default class Quiz {
  constructor({ playerName, category, difficulty, amount }, container) {
    this.playerName = playerName || "Player";
    this.category = category;
    this.difficulty = difficulty;
    this.amount = amount;
    this.container = container;

    this.questions = [];
    this.currentIndex = 0;

    this.score = 0;
    this.correctCount = 0;
    this.streak = 0;
    this.bestStreak = 0;

    this.timeLeft = QUESTION_TIME;
    this.timerId = null;
    this.locked = false;

    this.leaderboard = [];

    this.handleKeydown = this.handleKeydown.bind(this);
  }

  /* ============================ API ============================ */

  async fetchQuestions() {
    let url = `${API_URL}?amount=${this.amount}`;
    if (this.category) url += `&category=${this.category}`;
    if (this.difficulty) url += `&difficulty=${this.difficulty}`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Network error while fetching questions.");
    }

    const data = await response.json();

    if (data.response_code !== 0 || !data.results || !data.results.length) {
      throw new Error(
        "Couldn't find enough questions for that combination. Try a different category, difficulty or a smaller number of questions."
      );
    }

    this.questions = data.results.map((q) => new Question(q));
  }

  /* ============================ Flow ============================ */

  async start() {
    this.renderLoading();

    try {
      await this.fetchQuestions();
      document.addEventListener("keydown", this.handleKeydown);
      this.showQuestion();
    } catch (err) {
      this.renderError(err.message);
    }
  }

  showQuestion() {
    this.locked = false;
    this.timeLeft = QUESTION_TIME;

    const question = this.questions[this.currentIndex];
    this.renderQuestion(question);
    this.startTimer();
  }

  nextQuestion() {
    this.currentIndex++;

    const card = this.container.querySelector(".question-card");
    if (card) card.classList.add("exit");

    setTimeout(
      () => {
        if (this.currentIndex < this.questions.length) {
          this.showQuestion();
        } else {
          this.finish();
        }
      },
      card ? 350 : 0
    );
  }

  finish() {
    document.removeEventListener("keydown", this.handleKeydown);
    const isNewRecord = this.saveScore();
    this.renderResults(isNewRecord);
  }

  /* ============================ Timer ============================ */

  startTimer() {
    this.stopTimer();
    this.updateTimerUI();

    this.timerId = setInterval(() => {
      this.timeLeft--;
      this.updateTimerUI();

      if (this.timeLeft <= 0) {
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerId);
    this.timerId = null;
  }

  handleTimeUp() {
    this.stopTimer();
    if (this.locked) return;

    this.locked = true;
    this.streak = 0;
    this.playSound("wrong");
    this.revealAnswer(null, true);

    setTimeout(() => this.nextQuestion(), 2000);
  }

  /* ============================ Answering ============================ */

  handleAnswer(selectedAnswer) {
    if (this.locked) return;
    this.locked = true;
    this.stopTimer();

    const question = this.questions[this.currentIndex];
    const correct = question.isCorrect(selectedAnswer);

    if (correct) {
      this.correctCount++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const timeBonus = Math.max(0, this.timeLeft) * 5;
      const streakBonus = this.streak * 10;
      this.score += 100 + timeBonus + streakBonus;

      this.playSound("correct");
    } else {
      this.streak = 0;
      this.playSound("wrong");
    }

    this.revealAnswer(selectedAnswer, false);
    setTimeout(() => this.nextQuestion(), 1400);
  }

  handleKeydown(e) {
    if (this.locked) return;

    const num = parseInt(e.key, 10);
    if (!num) return;

    const buttons = this.container.querySelectorAll(".answer-btn");
    const btn = buttons[num - 1];
    if (btn) btn.click();
  }

  /* ============================ Sound Effects ============================ */

  playSound(type) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      if (type === "correct") {
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(523.25, ctx.currentTime);
        oscillator.frequency.setValueAtTime(783.99, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.3);
      } else {
        oscillator.type = "sawtooth";
        oscillator.frequency.setValueAtTime(180, ctx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(
          80,
          ctx.currentTime + 0.35
        );
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
        oscillator.start();
        oscillator.stop(ctx.currentTime + 0.35);
      }
    } catch (err) {
      console.warn("Sound effect could not be played:", err);
    }
  }

  /* ============================ Leaderboard ============================ */

  getLeaderboard() {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  saveScore() {
    const board = this.getLeaderboard();
    const percentage = Math.round(
      (this.correctCount / this.questions.length) * 100
    );

    const isNewRecord = board.length === 0 || this.score > board[0].score;

    board.push({
      name: this.playerName,
      score: this.score,
      percentage,
      date: new Date().toLocaleDateString(),
    });

    board.sort((a, b) => b.score - a.score);
    this.leaderboard = board.slice(0, LEADERBOARD_SIZE);

    localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(this.leaderboard));
    return isNewRecord;
  }

  /* ============================ Rendering ============================ */

  escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  renderLoading() {
    document.getElementById("quizOptions").classList.add("hidden");
    this.container.innerHTML = `
      <div class="game-card loading-overlay">
        <div class="loading-spinner"></div>
        <p class="loading-text">Loading Questions...</p>
      </div>
    `;
  }

  renderError(message) {
    this.container.innerHTML = `
      <div class="game-card error-card">
        <div class="error-icon"><i class="fa-solid fa-triangle-exclamation"></i></div>
        <h2 class="error-title">Something Went Wrong</h2>
        <p class="error-message">${this.escapeHTML(message)}</p>
        <button class="btn-play" id="backToStartBtn">
          <i class="fa-solid fa-rotate-left"></i> Back to Menu
        </button>
      </div>
    `;

    document.getElementById("backToStartBtn").addEventListener("click", () => {
      this.container.innerHTML = "";
      document.getElementById("quizOptions").classList.remove("hidden");
    });
  }

  renderQuestion(question) {
    const progress = Math.round(
      (this.currentIndex / this.questions.length) * 100
    );
    const keys = ["1", "2", "3", "4"];

    this.container.innerHTML = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label">Progress</span>
            <span class="xp-value">${this.currentIndex + 1} / ${
      this.questions.length
    }</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width:${progress}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <span class="stat-badge category">
            <i class="fa-solid fa-layer-group"></i> ${this.escapeHTML(
              question.category
            )}
          </span>
          <span class="stat-badge difficulty ${question.difficulty}">
            <i class="fa-solid fa-gauge-high"></i> ${question.difficulty}
          </span>
          <span class="stat-badge counter">
            <i class="fa-solid fa-star"></i> Score: ${this.score}
          </span>
          <span class="stat-badge timer" id="timerBadge">
            <i class="fa-solid fa-clock"></i> <span id="timerValue">${QUESTION_TIME}</span>s
          </span>
        </div>

        <p class="question-text">${this.escapeHTML(question.text)}</p>

        <div class="answers-grid" id="answersGrid">
          ${question.answers
            .map(
              (answer, i) => `
              <button class="answer-btn" data-answer-index="${i}">
                <span class="answer-key">${keys[i]}</span>
                <span class="answer-text">${this.escapeHTML(answer)}</span>
              </button>
            `
            )
            .join("")}
        </div>

        <p class="keyboard-hint">Press 1-${
          question.answers.length
        } on your keyboard to answer</p>
      </div>
    `;

    this.container.querySelectorAll(".answer-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const index = parseInt(btn.dataset.answerIndex, 10);
        this.handleAnswer(question.answers[index]);
      });
    });
  }

  updateTimerUI() {
    const timerValue = document.getElementById("timerValue");
    const timerBadge = document.getElementById("timerBadge");
    if (!timerValue) return;

    timerValue.textContent = this.timeLeft;
    if (timerBadge) {
      timerBadge.classList.toggle("warning", this.timeLeft <= 5);
    }
  }

  revealAnswer(selectedAnswer, timeUp) {
    const question = this.questions[this.currentIndex];
    const buttons = this.container.querySelectorAll(".answer-btn");

    buttons.forEach((btn) => {
      const index = parseInt(btn.dataset.answerIndex, 10);
      const answer = question.answers[index];

      btn.classList.add("disabled");

      if (answer === question.correctAnswer) {
        btn.classList.add(timeUp ? "correct-reveal" : "correct");
      } else if (answer === selectedAnswer) {
        btn.classList.add("wrong");
      }
    });

    if (timeUp) {
      const card = this.container.querySelector(".question-card");
      const hint = this.container.querySelector(".keyboard-hint");
      const msg = document.createElement("p");
      msg.className = "time-up-message";
      msg.innerHTML = `<i class="fa-solid fa-hourglass-end"></i> Time's Up!`;
      card.insertBefore(msg, hint);
    }
  }

  renderResults(isNewRecord) {
    const percentage = Math.round(
      (this.correctCount / this.questions.length) * 100
    );

    this.container.innerHTML = `
      <div class="game-card results-card">
        <div class="results-trophy"><i class="fa-solid fa-trophy"></i></div>
        <h2 class="results-title">Quiz Complete!</h2>
        <div class="results-score-display">${this.score}</div>
        <p class="results-percentage">
          ${this.escapeHTML(this.playerName)}, you answered ${
      this.correctCount
    }/${this.questions.length}
          correctly (${percentage}%) &middot; Best streak: ${this.bestStreak}
        </p>
        ${
          isNewRecord
            ? `<div class="new-record-badge"><i class="fa-solid fa-crown"></i> New Top Score!</div>`
            : ""
        }

        <div class="leaderboard">
          <h3 class="leaderboard-title"><i class="fa-solid fa-ranking-star"></i> Leaderboard</h3>
          <ul class="leaderboard-list">
            ${this.leaderboard
              .map((entry, i) => {
                const rankClass =
                  i === 0
                    ? "gold"
                    : i === 1
                    ? "silver"
                    : i === 2
                    ? "bronze"
                    : "";
                return `
                  <li class="leaderboard-item ${rankClass}">
                    <span class="leaderboard-rank">#${i + 1}</span>
                    <span class="leaderboard-name">${this.escapeHTML(
                      entry.name
                    )}</span>
                    <span class="leaderboard-score">${entry.score}</span>
                  </li>
                `;
              })
              .join("")}
          </ul>
        </div>

        <div class="action-buttons">
          <button class="btn-restart" id="playAgainBtn">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;

    document.getElementById("playAgainBtn").addEventListener("click", () => {
      this.container.innerHTML = "";
      document.getElementById("quizOptions").classList.remove("hidden");
    });
  }
}

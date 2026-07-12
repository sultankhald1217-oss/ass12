import Quiz from "./quiz.js";

const form = document.getElementById("quizOptions");
const startBtn = document.getElementById("startQuiz");
const questionsContainer = document.getElementById("questionsContainer");

const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyInput = document.getElementById("difficultyOptions");
const questionsNumberInput = document.getElementById("questionsNumber");

function showFormError(message) {
  clearFormError();

  const error = document.createElement("div");
  error.className = "form-error";
  error.id = "formError";
  error.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;

  form.prepend(error);
}

function clearFormError() {
  const existing = document.getElementById("formError");
  if (existing) existing.remove();
}

function validate({ amount }) {
  if (!amount || amount < 1 || amount > 50) {
    return "Please choose a number of questions between 1 and 50.";
  }
  return null;
}

startBtn.addEventListener("click", () => {
  clearFormError();

  const options = {
    playerName: playerNameInput.value.trim() || "Player",
    category: categoryInput.value,
    difficulty: difficultyInput.value,
    amount: parseInt(questionsNumberInput.value, 10),
  };

  const error = validate(options);
  if (error) {
    showFormError(error);
    return;
  }

  const quiz = new Quiz(options, questionsContainer);
  quiz.start();
});

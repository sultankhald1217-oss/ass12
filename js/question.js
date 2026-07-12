export default class Question {
  constructor({
    category,
    type,
    difficulty,
    question,
    correct_answer,
    incorrect_answers,
  }) {
    this.category = this.decodeHTML(category);
    this.type = type;
    this.difficulty = difficulty;
    this.text = this.decodeHTML(question);
    this.correctAnswer = this.decodeHTML(correct_answer);
    this.incorrectAnswers = incorrect_answers.map((a) => this.decodeHTML(a));

    this.answers = this.shuffleAnswers();
  }

  decodeHTML(html) {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = html;
    return textarea.value;
  }

  shuffleAnswers() {
    const all = [...this.incorrectAnswers, this.correctAnswer];

    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }

    return all;
  }

  isCorrect(answer) {
    return answer === this.correctAnswer;
  }
}

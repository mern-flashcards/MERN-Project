
import "./DeckCard.css";

function DeckCard({ deck, onClick }) {
  const ratings = Array.isArray(deck.ratings) ? deck.ratings : [];
  const averageDifficulty = ratings.length
    ? ratings.reduce((total, rating) => total + rating.difficulty, 0) / ratings.length
    : null;

  const difficultyColor = averageDifficulty === null
    ? "#858597"
    : ["#22a06b", "#8bbd45", "#d2ae35", "#e68b35", "#dc4d4d"][
        Math.max(0, Math.min(4, Math.floor(averageDifficulty) - 1))
      ];

  return (
    <button
      className="deck-card"
      onClick={() => onClick(deck)}
    >
      <div className="deck-card-icon">
        <span>▤</span>
      </div>

      <div className="deck-card-content">
        <span className="deck-card-name">
          {deck.deckName || "Untitled Deck"}
        </span>

        <span className="deck-card-description">
          {deck.numCards || 0} cards
        </span>
      </div>

      <span
        className="deck-card-difficulty"
        style={{ color: difficultyColor }}
      >
        Average Difficulty: {averageDifficulty !== null
          ? `${averageDifficulty.toFixed(1)} / 5`
          : "— / 5"}
      </span>

      <span className="deck-card-arrow">›</span>
    </button>
  );
}

export default DeckCard;

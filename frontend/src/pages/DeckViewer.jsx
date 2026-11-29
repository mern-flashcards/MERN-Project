import { useEffect, useState } from "react";
import "./DeckViewer.css";

const API_BASE = "";

function DeckViewer({ deckId }) {
  const [deck, setDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [saving, setSaving] = useState(false);
  const [cardError, setCardError] = useState("");

  const [showDifficulty, setShowDifficulty] = useState(false);
  const [difficulty, setDifficulty] = useState(null);
  const [averageDifficulty, setAverageDifficulty] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);
  const [savingRating, setSavingRating] = useState(false);
  const [ratingError, setRatingError] = useState("");

  const difficultyLabels = [
    "Very Easy",
    "Easy",
    "Medium",
    "Hard",
    "Very Hard",
  ];

  function getUserId() {
    try {
      const user = JSON.parse(sessionStorage.getItem("user"));
      return user?._id || user?.id || user?.userId || null;
    } catch {
      return null;
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadDeck() {
      try {
        const userId = getUserId();
        const query = userId
          ? `?userId=${encodeURIComponent(userId)}`
          : "";

        const response = await fetch(
          `${API_BASE}/decks/${deckId}${query}`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Unable to load deck.");
        }

        if (!cancelled) {
          const sortedCards = [...(data.cards || [])].sort(
            (a, b) => a.index - b.index
          );

          setDeck(data.deck);
          setCards(sortedCards);
          setCurrentIndex(0);

          setAverageDifficulty(
            data.ratingStats?.averageDifficulty || 0
          );
          setRatingCount(data.ratingStats?.ratingCount || 0);
          setDifficulty(data.ratingStats?.userDifficulty || null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDeck();

    return () => {
      cancelled = true;
    };
  }, [deckId]);

  const currentCard = cards[currentIndex];

  useEffect(() => {
    function handleKeyDown(event) {
      const activeElement = document.activeElement;
      const isTyping =
        activeElement.tagName === "INPUT" ||
        activeElement.tagName === "TEXTAREA" ||
        activeElement.isContentEditable;

      if (isTyping || showAddForm || !currentCard) {
        return;
      }

      switch (event.code) {
        case "Space":
          event.preventDefault();
          setShowBack((previous) => !previous);
          break;

        case "ArrowUp":
          event.preventDefault();
          setShowBack(false);
          break;

        case "ArrowDown":
          event.preventDefault();
          setShowBack(true);
          break;

        case "ArrowRight":
          event.preventDefault();
          if (currentIndex < cards.length - 1) {
            setCurrentIndex((previous) => previous + 1);
            setShowBack(false);
          }
          break;

        case "ArrowLeft":
          event.preventDefault();
          if (currentIndex > 0) {
            setCurrentIndex((previous) => previous - 1);
            setShowBack(false);
          }
          break;

        default:
          break;
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [currentIndex, cards.length, currentCard, showAddForm]);

  const filteredCards = cards
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => {
      const query = search.toLowerCase();

      return (
        (card.front || "").toLowerCase().includes(query) ||
        (card.back || "").toLowerCase().includes(query)
      );
    });

  function selectCard(index) {
    setCurrentIndex(index);
    setShowBack(false);
  }

  function goBack() {
    window.location.href = "/dashboard";
  }

  async function handleDifficultyRating(value) {
    const userId = getUserId();

    if (!userId) {
      setRatingError("Please log in before rating this deck.");
      return;
    }

    setSavingRating(true);
    setRatingError("");

    try {
      const response = await fetch(
        `${API_BASE}/decks/${deckId}/ratings`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId,
            difficulty: value,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save rating.");
      }

      setDifficulty(data.ratingStats.userDifficulty);
      setAverageDifficulty(data.ratingStats.averageDifficulty);
      setRatingCount(data.ratingStats.ratingCount);
      setShowDifficulty(false);
    } catch (err) {
      setRatingError(err.message);
    } finally {
      setSavingRating(false);
    }
  }

  async function handleAddCard(event) {
    event.preventDefault();

    if (!front.trim() || !back.trim()) {
      setCardError("Please enter both sides of the flashcard.");
      return;
    }

    setSaving(true);
    setCardError("");

    try {
      const response = await fetch(`${API_BASE}/decks/${deckId}/cards`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          front: front.trim(),
          back: back.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create flashcard.");
      }

      setCards((previousCards) => [...previousCards, data.card]);
      setCurrentIndex(cards.length);
      setShowBack(false);

      setDeck(data.deck || {
        ...deck,
        numCards: cards.length + 1,
      });

      setFront("");
      setBack("");
      setShowAddForm(false);
      setSearch("");
    } catch (err) {
      setCardError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className="deck-page-message">Loading deck...</main>;
  }

  if (error) {
    return (
      <main className="deck-page-message">
        <p>{error}</p>
        <button onClick={goBack}>Back to Dashboard</button>
      </main>
    );
  }

  return (
    <main className="deck-page">
      <header className="deck-page-header">
        <button onClick={goBack} className="deck-back-button">
          ← Dashboard
        </button>

        <div className="deck-title-area">
          <h1>{deck?.deckName || "Untitled Deck"}</h1>
          <p>{deck?.description || "Study your flashcards."}</p>
        </div>

        <div className="deck-header-right">
          <span>{cards.length} cards</span>

          <div className="deck-rating">
            <div className="deck-rating-overview">
              <div
                className={`deck-rating-score ${
                  averageDifficulty > 0
                    ? `score-${Math.floor(averageDifficulty)}`
                    : ""
                }`}
              >
                <strong>
                  {averageDifficulty > 0
                    ? averageDifficulty.toFixed(1)
                    : "—"}
                </strong>
                <span>/ 5</span>
              </div>

              <div className="deck-rating-details">
                <strong>Deck difficulty</strong>
                <span>
                  {ratingCount === 0
                    ? "No ratings yet"
                    : `${ratingCount} ${
                        ratingCount === 1 ? "rating" : "ratings"
                      }`}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="deck-rating-button"
              onClick={() => {
                setShowDifficulty((previous) => !previous);
                setRatingError("");
              }}
              disabled={savingRating}
            >
              {difficulty ? "Change your rating" : "Rate this deck"}
              <span>{showDifficulty ? "−" : "+"}</span>
            </button>

            {showDifficulty && (
              <div className="deck-rating-picker">
                <p>How difficult is this deck?</p>

                <div className="deck-rating-options">
                  {difficultyLabels.map((label, index) => {
                    const value = index + 1;

                    return (
                      <button
                        type="button"
                        key={value}
                        className={
                          difficulty === value ? "selected" : ""
                        }
                        disabled={savingRating}
                        onClick={() => handleDifficultyRating(value)}
                      >
                        <strong>{value}</strong>
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                {savingRating && (
                  <p className="deck-rating-status">Saving rating...</p>
                )}

                {ratingError && (
                  <p className="add-card-error">{ratingError}</p>
                )}
              </div>
            )}

            {!showDifficulty && ratingError && (
              <p className="add-card-error">{ratingError}</p>
            )}

            {difficulty && !showDifficulty && (
              <p className="deck-rating-your-score">
                Your rating: {difficulty}/5 · {difficultyLabels[difficulty - 1]}
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="deck-page-content">
        <section className="deck-study-area">
          {currentCard ? (
            <>
              <p className="deck-card-counter">
                Card {currentIndex + 1} of {cards.length}
              </p>

              <button
                className={`study-flashcard ${showBack ? "flipped" : ""}`}
                onClick={() => setShowBack((previous) => !previous)}
              >
                <span className="study-flashcard-label">
                  {showBack ? "BACK" : "FRONT"}
                </span>

                <span className="study-flashcard-text">
                  {showBack
                    ? currentCard.back || "No answer provided"
                    : currentCard.front || "No question provided"}
                </span>

                <span className="study-flashcard-hint">
                  Click to {showBack ? "see question" : "reveal answer"}
                </span>
              </button>

              <div className="deck-card-controls">
                <button
                  onClick={() => selectCard(currentIndex - 1)}
                  disabled={currentIndex === 0}
                >
                  Previous
                </button>

                <button
                  onClick={() => selectCard(currentIndex + 1)}
                  disabled={currentIndex === cards.length - 1}
                >
                  Next
                </button>
              </div>
            </>
          ) : (
            <div className="deck-empty-study">
              <h2>No flashcards yet</h2>
              <p>Add your first flashcard using the panel on the right.</p>
            </div>
          )}
        </section>

        <aside className="deck-card-sidebar">
          <div className="deck-sidebar-header">
            <div>
              <h2>Flashcards</h2>
              <p>{cards.length} cards in this deck</p>
            </div>

            <button
              className="add-card-button"
              onClick={() => {
                setShowAddForm((previous) => !previous);
                setCardError("");
              }}
            >
              {showAddForm ? "Cancel" : "+ Add Card"}
            </button>
          </div>

          {showAddForm && (
            <form className="add-card-form" onSubmit={handleAddCard}>
              <h3>New Flashcard</h3>

              <label htmlFor="card-front">Front / Question</label>
              <textarea
                id="card-front"
                placeholder="Enter the question..."
                value={front}
                onChange={(event) => setFront(event.target.value)}
                disabled={saving}
                required
              />

              <label htmlFor="card-back">Back / Answer</label>
              <textarea
                id="card-back"
                placeholder="Enter the answer..."
                value={back}
                onChange={(event) => setBack(event.target.value)}
                disabled={saving}
                required
              />

              {cardError && (
                <p className="add-card-error">{cardError}</p>
              )}

              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Flashcard"}
              </button>
            </form>
          )}

          {selectedClass && (
            <input
              className="deck-card-search"
              type="search"
              placeholder="Search cards..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          )}

          <div className="deck-sidebar-list">
            {filteredCards.map(({ card, index }) => (
              <button
                type="button"
                key={card._id}
                className={`deck-sidebar-card ${
                  currentIndex === index ? "selected" : ""
                }`}
                onClick={() => selectCard(index)}
              >
                <span>Card {index + 1}</span>
                <strong>{card.front || "Empty card"}</strong>
                <small>{card.back || "No answer"}</small>
              </button>
            ))}

            {filteredCards.length === 0 && (
              <p className="deck-sidebar-empty">
                {cards.length === 0
                  ? "No cards yet. Add your first flashcard above."
                  : "No matching cards found."}
              </p>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

export default DeckViewer;

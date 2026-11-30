
import { useEffect, useState } from "react";
import "./DeckViewer.css";

const API_BASE = "";

// "Tap" on touch screens (phones, the mobile app), "Click" with a mouse.
const TAP_VERB =
  typeof window !== "undefined" &&
  window.matchMedia?.("(pointer: coarse)").matches
    ? "Tap"
    : "Click";

function DeckViewer({ deckId }) {
  const [deck, setDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showBack, setShowBack] = useState(false);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("default");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [saving, setSaving] = useState(false);
  const [cardError, setCardError] = useState("");

  const [deletingCardId, setDeletingCardId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const [showDifficulty, setShowDifficulty] = useState(false);
  const [difficulty, setDifficulty] = useState(null);
  const [averageDifficulty, setAverageDifficulty] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);
  const [savingRating, setSavingRating] = useState(false);
  const [ratingError, setRatingError] = useState("");

  const [savingHelpfulness, setSavingHelpfulness] = useState(false);
  const [helpfulnessError, setHelpfulnessError] = useState("");

  const difficultyLabels = [
    "Very Easy",
    "Easy",
    "Medium",
    "Hard",
    "Very Hard",
  ];

  function getUserId() {
    try {
      const user = JSON.parse(sessionStorage.getItem("user") || "null");
      return user?._id || user?.id || user?.userId || null;
    } catch {
      return null;
    }
  }

  function getCreatorId(card) {
    if (!card?.createdBy) return null;

    return typeof card.createdBy === "object"
      ? card.createdBy._id?.toString()
      : card.createdBy.toString();
  }

  function getCreatorName(card) {
    const creator = card?.createdBy;

    if (!creator || typeof creator !== "object") {
      return "";
    }

    const name = `${creator.firstName || ""} ${creator.lastName || ""}`.trim();

    return name || creator.login || "";
  }

  function isCardCreator(card) {
    const userId = getUserId();
    return !!userId && getCreatorId(card) === userId.toString();
  }

  function canDeleteCard(card) {
    const userId = getUserId();

    if (!userId || !card) {
      return false;
    }

    const deckOwnerId = deck?.userId?._id || deck?.userId;

    return (
      deckOwnerId?.toString() === userId.toString() ||
      isCardCreator(card)
    );
  }

  function getHelpfulnessPercentage(card) {
    const stats = card.helpfulnessStats || {};
    const percentage = Number(stats.helpfulnessPercentage);

    if (stats.helpfulnessPercentage != null && Number.isFinite(percentage)) {
      return percentage;
    }

    const upvotes = stats.upvotes || 0;
    const downvotes = stats.downvotes || 0;
    const totalVotes = upvotes + downvotes;

    return totalVotes > 0
      ? (upvotes / totalVotes) * 100
      : null;
  }

  function getHelpfulnessColor(percentage) {
    if (percentage === null) {
      return "#6b6a7d";
    }

    // Dark enough that every blend between these stays at least 4.5:1
    // against the white and lavender card backgrounds.
    const red = [180, 45, 45];
    const yellow = [138, 104, 0];
    const green = [28, 117, 64];

    const start = percentage <= 50 ? red : yellow;
    const end = percentage <= 50 ? yellow : green;
    const amount = percentage <= 50
      ? percentage / 50
      : (percentage - 50) / 50;

    const rgb = start.map((value, index) =>
      Math.round(value + (end[index] - value) * amount)
    );

    return `rgb(${rgb.join(", ")})`;
  }

  useEffect(() => {
    let cancelled = false;

    async function loadDeck() {
      try {
        const userId = getUserId();
        const query = userId
          ? `?userId=${encodeURIComponent(userId)}`
          : "";

        const response = await fetch(`${API_BASE}/decks/${deckId}${query}`);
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

          setAverageDifficulty(data.ratingStats?.averageDifficulty || 0);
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
    })
    .sort((a, b) => {
      if (sortOrder === "default") {
        return a.index - b.index;
      }

      const aPercentage = getHelpfulnessPercentage(a.card);
      const bPercentage = getHelpfulnessPercentage(b.card);

      if (aPercentage === null && bPercentage === null) {
        return a.index - b.index;
      }

      if (aPercentage === null) return 1;
      if (bPercentage === null) return -1;

      const difference = sortOrder === "most"
        ? bPercentage - aPercentage
        : aPercentage - bPercentage;

      return difference || a.index - b.index;
    });

  function selectCard(index) {
    setCurrentIndex(index);
    setShowBack(false);
    setDeleteError("");
    setHelpfulnessError("");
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
      const response = await fetch(`${API_BASE}/decks/${deckId}/ratings`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          difficulty: value,
        }),
      });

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

  async function handleHelpfulnessVote(vote) {
    const userId = getUserId();

    if (!userId) {
      setHelpfulnessError("Please log in before voting.");
      return;
    }

    if (!currentCard || savingHelpfulness) {
      return;
    }

    setSavingHelpfulness(true);
    setHelpfulnessError("");

    try {
      const response = await fetch(
        `${API_BASE}/decks/${deckId}/cards/${currentCard._id}/helpfulness`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ userId, vote }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save vote.");
      }

      setCards((previous) =>
        previous.map((card) =>
          card._id === currentCard._id
            ? { ...card, helpfulnessStats: data.helpfulnessStats }
            : card
        )
      );
    } catch (err) {
      setHelpfulnessError(err.message);
    } finally {
      setSavingHelpfulness(false);
    }
  }

  async function handleAddCard(event) {
    event.preventDefault();

    const userId = getUserId();

    if (!userId) {
      setCardError("Please log in before adding a flashcard.");
      return;
    }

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
          userId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create flashcard.");
      }

      const newCard = data.card;
      const updatedCards = [...cards, newCard];

      setCards(updatedCards);
      setCurrentIndex(updatedCards.length - 1);
      setShowBack(false);

      setDeck(data.deck || {
        ...deck,
        numCards: updatedCards.length,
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

  async function handleDeleteCard(card) {
    if (!card || !canDeleteCard(card) || deletingCardId) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this flashcard?"
    );

    if (!confirmed) {
      return;
    }

    const userId = getUserId();

    setDeletingCardId(card._id);
    setDeleteError("");

    try {
      const response = await fetch(
        `${API_BASE}/decks/${deckId}/cards/${card._id}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ userId }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete flashcard.");
      }

      const deletedIndex = cards.findIndex(
        (item) => item._id === card._id
      );

      const updatedCards = cards.filter(
        (item) => item._id !== card._id
      );

      setCards(updatedCards);

      if (updatedCards.length === 0) {
        setCurrentIndex(0);
      } else if (deletedIndex < currentIndex) {
        setCurrentIndex((previous) => previous - 1);
      } else if (deletedIndex === currentIndex) {
        setCurrentIndex(Math.min(currentIndex, updatedCards.length - 1));
      }

      setShowBack(false);
      setDeck(data.deck || {
        ...deck,
        numCards: updatedCards.length,
      });
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setDeletingCardId(null);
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

  const helpfulnessStats = currentCard?.helpfulnessStats || {};
  const upvotes = helpfulnessStats.upvotes || 0;
  const downvotes = helpfulnessStats.downvotes || 0;
  const helpfulnessPercentage = helpfulnessStats.helpfulnessPercentage;
  const userVote = helpfulnessStats.userVote || null;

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
                        className={difficulty === value ? "selected" : ""}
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

              <div className="deck-card-controls">
                <button
                  onClick={() => selectCard(currentIndex - 1)}
                  disabled={currentIndex === 0 || !!deletingCardId}
                >
                  Previous
                </button>

                <button
                  onClick={() => selectCard(currentIndex + 1)}
                  disabled={
                    currentIndex === cards.length - 1 || !!deletingCardId
                  }
                >
                  Next
                </button>
              </div>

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
                  {TAP_VERB} to {showBack ? "see question" : "reveal answer"}
                </span>
              </button>

              <div className="study-card-meta">
                <span className="study-card-creator">
                  {getCreatorName(currentCard)
                    ? `Created by ${getCreatorName(currentCard)}`
                    : "Creator unknown"}
                </span>

                {canDeleteCard(currentCard) && (
                  <button
                    type="button"
                    className="study-card-delete"
                    onClick={() => handleDeleteCard(currentCard)}
                    disabled={!!deletingCardId}
                  >
                    Delete card
                  </button>
                )}
              </div>

              <div className="study-card-helpfulness">
                <span className="helpfulness-label">Was this card helpful?</span>

                <div className="helpfulness-actions">
                  <button
                    type="button"
                    className={`helpfulness-button helpfulness-up ${
                      userVote === "up" ? "selected" : ""
                    }`}
                    onClick={() => handleHelpfulnessVote("up")}
                    disabled={savingHelpfulness}
                    aria-label="Mark this card helpful"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3Zm0 0 5-8c2 0 3 1 3 3l-1 5h5a2 2 0 0 1 2 2l-2 7a2 2 0 0 1-2 2H7" />
                    </svg>
                    <span>{upvotes}</span>
                  </button>

                  <button
                    type="button"
                    className={`helpfulness-button helpfulness-down ${
                      userVote === "down" ? "selected" : ""
                    }`}
                    onClick={() => handleHelpfulnessVote("down")}
                    disabled={savingHelpfulness}
                    aria-label="Mark this card not helpful"
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M7 14V3H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3Zm0 0 5 8c2 0 3-1 3-3l-1-5h5a2 2 0 0 0 2-2l-2-7a2 2 0 0 0-2-2H7" />
                    </svg>
                    <span>{downvotes}</span>
                  </button>

                  <span className="helpfulness-percentage">
                    {helpfulnessPercentage == null
                      ? "No votes yet"
                      : `${helpfulnessPercentage}% helpful`}
                  </span>
                </div>

                {savingHelpfulness && (
                  <span className="helpfulness-status">Saving vote...</span>
                )}

                {helpfulnessError && (
                  <p className="add-card-error">{helpfulnessError}</p>
                )}
              </div>

              {deleteError && (
                <p className="add-card-error study-card-delete-error">
                  {deleteError}
                </p>
              )}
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

          <input
            className="deck-card-search"
            type="search"
            placeholder="Search cards..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            className="deck-card-sort"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value)}
            aria-label="Sort flashcards"
          >
            <option value="default">Default order</option>
            <option value="most">Most helpful</option>
            <option value="least">Least helpful</option>
          </select>

          <div className="deck-sidebar-list">
            {filteredCards.map(({ card, index }) => {
              const percentage = getHelpfulnessPercentage(card);

              return (
                <div
                  key={card._id}
                  className={`deck-sidebar-card ${
                    currentIndex === index ? "selected" : ""
                  }`}
                  onClick={() => selectCard(index)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      selectCard(index);
                    }
                  }}
                >
                  <span>Card {index + 1}</span>

                  <strong>{card.front || "Empty card"}</strong>
                  <small>{card.back || "No answer"}</small>

                  <span
                    className="deck-card-helpfulness"
                    style={{
                      color: getHelpfulnessColor(percentage),
                    }}
                    title={
                      percentage === null
                        ? "No votes yet"
                        : `${percentage}% helpful`
                    }
                  >
                    Helpfulness: {percentage === null
                      ? "No votes"
                      : `${Math.round(percentage)}%`}
                  </span>

                  <div className="deck-sidebar-card-icons">
                    {isCardCreator(card) && (
                      <span
                        className="creator-icon"
                        title="You created this card"
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="m14 6 4 4M4 20l4.5-1 10.8-10.8a2.1 2.1 0 0 0-3-3L5.5 16 4 20Z" />
                        </svg>
                      </span>
                    )}

                    {canDeleteCard(card) && (
                      <button
                        type="button"
                        className="delete-icon"
                        title="Delete card"
                        aria-label={`Delete card ${index + 1}`}
                        disabled={!!deletingCardId}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDeleteCard(card);
                        }}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M3 6h18M8 6V4h8v2m-11 0 1 14h12l1-14M10 10v7m4-7v7" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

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

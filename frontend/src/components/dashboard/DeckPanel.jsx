
import { useEffect, useState } from "react";
import DeckCard from "./DeckCard";
import "./DeckPanel.css";

function getId(value) {
  if (!value) return "";
  return String(typeof value === "object" ? value._id : value);
}

function getAverageDifficulty(deck) {
  if (typeof deck.ratingStats?.averageDifficulty === "number") {
    return deck.ratingStats.averageDifficulty;
  }

  if (typeof deck.averageDifficulty === "number") {
    return deck.averageDifficulty;
  }

  const ratings = Array.isArray(deck.ratings) ? deck.ratings : [];
  const difficulties = ratings
    .map((rating) => Number(rating.difficulty))
    .filter(Number.isFinite);

  if (difficulties.length === 0) return null;

  return difficulties.reduce((sum, value) => sum + value, 0) / difficulties.length;
}

function DeckPanel({
  selectedClass,
  decks = [],
  user,
  onSelectDeck,
  onAddDeck,
  onDeleteDeck,
  deletingDeckId,
}) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("original");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [deckName, setDeckName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setSearch("");
    setSortBy("original");
    setShowCreateForm(false);
  }, [selectedClass?._id]);

  const filteredDecks = decks
    .filter((deck) =>
      (deck.deckName || "").toLowerCase().includes(search.toLowerCase())
    )
    .map((deck, index) => ({
      deck,
      index,
      difficulty: getAverageDifficulty(deck),
    }));

  if (sortBy === "alphabetical") {
    filteredDecks.sort((a, b) =>
      (a.deck.deckName || "").localeCompare(b.deck.deckName || "")
    );
  } else if (sortBy === "difficulty-low") {
    filteredDecks.sort((a, b) => {
      if (a.difficulty === null) return 1;
      if (b.difficulty === null) return -1;
      return a.difficulty - b.difficulty || a.index - b.index;
    });
  } else if (sortBy === "difficulty-high") {
    filteredDecks.sort((a, b) => {
      if (a.difficulty === null) return 1;
      if (b.difficulty === null) return -1;
      return b.difficulty - a.difficulty || a.index - b.index;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!deckName.trim()) return;

    setCreating(true);
    setError("");

    try {
      await onAddDeck({
        deckName: deckName.trim(),
        description: description.trim(),
      });

      setDeckName("");
      setDescription("");
      setShowCreateForm(false);
    } catch (err) {
      setError(err.message || "Unable to create deck.");
    } finally {
      setCreating(false);
    }
  }

  function canDeleteDeck(deck) {
    const isDeckOwner = getId(deck.userId) === getId(user?._id);
    const isClassOwner = getId(selectedClass?.owner) === getId(user?._id);

    return isDeckOwner || isClassOwner;
  }

  function handleDeleteClick(event, deck) {
    event.stopPropagation();

    if (!window.confirm(`Delete "${deck.deckName}" and all of its cards?`)) {
      return;
    }

    onDeleteDeck(deck);
  }

  return (
    <section className="dashboard-panel deck-panel">
      <div className="panel-heading">
        <div>
          <h2>
            {selectedClass ? `${selectedClass.name} Decks` : "Class Decks"}
          </h2>

          <p>
            {selectedClass
              ? "Choose a deck to start studying."
              : "Select a class to view its decks."}
          </p>
        </div>

        <span className="panel-count">
          {selectedClass ? decks.length : 0}
        </span>
      </div>

      {selectedClass && (
        <>
          <div className="deck-controls">
            <input
              className="panel-search"
              type="search"
              placeholder="Search decks..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />

            <select
              className="deck-sort"
              value={sortBy}
              aria-label="Deck sorting method"
              onChange={(event) => setSortBy(event.target.value)}
            >
              <option value="original">Original Order</option>
              <option value="alphabetical">Alphabetical (A–Z)</option>
              <option value="difficulty-low">Difficulty (Low–High)</option>
              <option value="difficulty-high">Difficulty (High–Low)</option>
            </select>
          </div>

          <button
            type="button"
            className="create-deck-button"
            onClick={() => {
              setShowCreateForm(!showCreateForm);
              setError("");
            }}
          >
            + Create Deck
          </button>
        </>
      )}

      {showCreateForm && (
        <form className="create-deck-form" onSubmit={handleSubmit}>
          <h3>Create a Deck</h3>

          <input
            type="text"
            placeholder="Deck name"
            value={deckName}
            onChange={(event) => setDeckName(event.target.value)}
            required
            disabled={creating}
          />

          <textarea
            placeholder="Description (optional)"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={creating}
          />

          {error && <p className="create-deck-error">{error}</p>}

          <div className="create-deck-actions">
            <button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create"}
            </button>

            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              disabled={creating}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!selectedClass ? (
        <p className="deck-panel-empty">
          Select a class on the left to see its decks.
        </p>
      ) : (
        <div className="deck-list">
          {filteredDecks.map(({ deck }) => (
            <div className="deck-list-item" key={deck._id}>
              <DeckCard
                deck={deck}
                onClick={onSelectDeck}
              />

              {canDeleteDeck(deck) && (
                <button
                  type="button"
                  className="delete-icon"
                  title="Delete deck"
                  aria-label={`Delete ${deck.deckName}`}
                  disabled={deletingDeckId === deck._id}
                  onClick={(event) => handleDeleteClick(event, deck)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 6h18M8 6V4h8v2m-11 0 1 14h12l1-14M10 10v7m4-7v7" />
                  </svg>
                </button>
              )}
            </div>
          ))}

          {filteredDecks.length === 0 && (
            <p className="deck-panel-empty">
              No decks found in this class.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export default DeckPanel;

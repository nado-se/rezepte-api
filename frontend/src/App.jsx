import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'

const RECIPES_URL = '/api/recipes'
const DISHES = ['🍲', '🥗', '🍝', '🥘', '🥞', '🥙']

async function apiRequest(url, options = {}) {
  const response = await fetch(url, options)

  if (response.status === 204) {
    return null
  }

  const text = await response.text()
  let payload = null

  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null
        ? payload.error || payload.message
        : payload
    throw new Error(message || `Anfrage fehlgeschlagen (${response.status})`)
  }

  return payload
}

function getTitle(recipe) {
  return recipe.title || recipe.titel || 'Rezept ohne Titel'
}

function getDifficulty(recipe) {
  return recipe.difficulty || recipe.schwierigkeit || 'Nicht angegeben'
}

function getMinutes(recipe) {
  return recipe.minutes ?? recipe.minuten
}

function getPortions(recipe) {
  return recipe.portions ?? recipe.portionen
}

function App() {
  const [recipes, setRecipes] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [search, setSearch] = useState('')
  const [difficultyFilter, setDifficultyFilter] = useState('Alle')
  const [selectedId, setSelectedId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [detailRefresh, setDetailRefresh] = useState(0)
  const [createOpen, setCreateOpen] = useState(false)
  const [savingRecipe, setSavingRecipe] = useState(false)
  const [createError, setCreateError] = useState('')
  const [ingredientName, setIngredientName] = useState('')
  const [ingredientAmount, setIngredientAmount] = useState('')
  const [savingIngredient, setSavingIngredient] = useState(false)
  const [ingredientError, setIngredientError] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [deleting, setDeleting] = useState(false)

  const loadRecipes = useCallback(async () => {
    setLoading(true)
    setLoadError('')

    try {
      const data = await apiRequest(RECIPES_URL)
      if (!Array.isArray(data)) {
        throw new Error('Die API hat keine gültige Rezeptliste zurückgegeben.')
      }
      setRecipes(data)
    } catch (error) {
      setLoadError(error.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadRecipes()
  }, [loadRecipes])

  useEffect(() => {
    if (selectedId === null) {
      setDetail(null)
      return
    }

    let active = true
    setDetailLoading(true)
    setDetailError('')
    setIngredientError('')

    apiRequest(`${RECIPES_URL}/${selectedId}`)
      .then((result) => {
        if (active) {
          setDetail(result?.data || result)
        }
      })
      .catch((error) => {
        if (active) {
          setDetailError(error.message)
        }
      })
      .finally(() => {
        if (active) {
          setDetailLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [selectedId, detailRefresh])

  const visibleRecipes = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('de')

    return recipes.filter((recipe) => {
      const matchesSearch = getTitle(recipe).toLocaleLowerCase('de').includes(term)
      const matchesDifficulty =
        difficultyFilter === 'Alle' || getDifficulty(recipe) === difficultyFilter
      return matchesSearch && matchesDifficulty
    })
  }, [recipes, search, difficultyFilter])

  const difficulties = useMemo(
    () => [...new Set(recipes.map(getDifficulty).filter((value) => value !== 'Nicht angegeben'))],
    [recipes],
  )

  async function handleCreateRecipe(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const payload = {
      titel: formData.get('titel').trim(),
      minuten: Number(formData.get('minuten')),
      portionen: Number(formData.get('portionen')),
      schwierigkeit: formData.get('schwierigkeit'),
    }

    setSavingRecipe(true)
    setCreateError('')

    try {
      const created = await apiRequest(RECIPES_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      setRecipes((current) => [...current, created])
      setCreateOpen(false)
      setSelectedId(created.id)
    } catch (error) {
      setCreateError(error.message)
    } finally {
      setSavingRecipe(false)
    }
  }

  async function handleAddIngredient(event) {
    event.preventDefault()
    if (!selectedId) return

    setSavingIngredient(true)
    setIngredientError('')

    try {
      await apiRequest(`${RECIPES_URL}/${selectedId}/ingredients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredientName: ingredientName.trim(),
          amount: ingredientAmount.trim(),
        }),
      })
      setIngredientName('')
      setIngredientAmount('')
      setDetailRefresh((value) => value + 1)
    } catch (error) {
      setIngredientError(error.message)
    } finally {
      setSavingIngredient(false)
    }
  }

  async function handleDeleteRecipe() {
    if (!detail || !apiKey.trim()) {
      setDetailError('Gib deinen API-Key ein, um ein Rezept zu löschen.')
      return
    }

    if (!window.confirm(`„${getTitle(detail)}“ wirklich löschen?`)) {
      return
    }

    setDeleting(true)
    setDetailError('')

    try {
      await apiRequest(`${RECIPES_URL}/${detail.id}`, {
        method: 'DELETE',
        headers: { 'x-api-key': apiKey.trim() },
      })
      setRecipes((current) => current.filter((recipe) => recipe.id !== detail.id))
      setSelectedId(null)
      setApiKey('')
    } catch (error) {
      setDetailError(error.message)
    } finally {
      setDeleting(false)
    }
  }

  function closeOverlays() {
    setSelectedId(null)
    setCreateOpen(false)
    setCreateError('')
    setDetailError('')
    setIngredientError('')
  }

  const recipeCount = recipes.length

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Kochzeit Startseite">
          <span className="brand-mark" aria-hidden="true">k</span>
          <span>kochzeit<span className="brand-period">.</span></span>
        </a>
        <div className="topbar-note">
          <span className="status-dot" />
          Dein digitales Rezeptbuch
        </div>
        <button className="button button-primary topbar-action" onClick={() => setCreateOpen(true)}>
          <span aria-hidden="true">＋</span> Rezept hinzufügen
        </button>
      </header>

      <section className="welcome">
        <div className="welcome-copy">
          <p className="eyebrow">GUT ESSEN, GANZ EINFACH</p>
          <h1>Was kochen wir <em>heute?</em></h1>
          <p className="welcome-description">
            Deine Lieblingsrezepte an einem Ort. Entdecken, ergänzen und immer wieder genießen.
          </p>
          <button className="button button-dark" onClick={() => setCreateOpen(true)}>
            <span aria-hidden="true">＋</span> Eigenes Rezept anlegen
          </button>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="art-sun" />
          <span className="art-emoji art-emoji-main">🥬</span>
          <span className="art-emoji art-emoji-small">🍋</span>
          <span className="art-sparkle sparkle-one">✳</span>
          <span className="art-sparkle sparkle-two">✦</span>
          <span className="art-caption">frisch auf den Tisch</span>
        </div>
      </section>

      <section className="stats-row" aria-label="Rezeptübersicht">
        <div className="stat-card">
          <span className="stat-icon">📖</span>
          <div><strong>{recipeCount}</strong><span>Rezepte gesammelt</span></div>
        </div>
        <div className="stat-card stat-card-tip">
          <span className="stat-icon">✿</span>
          <div><strong>Mit Liebe</strong><span>gekocht schmeckt's besser</span></div>
        </div>
      </section>

      <section className="recipes-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">DEINE SAMMLUNG</p>
            <h2>Alle Rezepte <span className="count-pill">{recipeCount}</span></h2>
          </div>
          <button className="text-button" onClick={() => setCreateOpen(true)}>
            Neues Rezept <span aria-hidden="true">↗</span>
          </button>
        </div>

        <div className="recipe-toolbar">
          <label className="search-field">
            <span className="search-icon" aria-hidden="true">⌕</span>
            <span className="sr-only">Rezepte suchen</span>
            <input
              type="search"
              placeholder="Rezept suchen ..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <kbd>⌘ K</kbd>
          </label>
          <div className="filter-group" aria-label="Nach Schwierigkeit filtern">
            {['Alle', ...difficulties].map((difficulty) => (
              <button
                className={`filter-chip ${difficultyFilter === difficulty ? 'is-active' : ''}`}
                key={difficulty}
                onClick={() => setDifficultyFilter(difficulty)}
                aria-pressed={difficultyFilter === difficulty}
              >
                {difficulty}
              </button>
            ))}
          </div>
        </div>

        {loadError && (
          <div className="notice notice-error" role="alert">
            <span>{loadError}</span>
            <button className="text-button" onClick={loadRecipes}>Erneut versuchen</button>
          </div>
        )}

        {loading ? (
          <div className="loading-state" role="status">
            <span className="loader" /> Rezepte werden geladen …
          </div>
        ) : visibleRecipes.length > 0 ? (
          <div className="recipe-grid">
            {visibleRecipes.map((recipe, index) => (
              <button
                className="recipe-card"
                key={recipe.id}
                onClick={() => setSelectedId(recipe.id)}
              >
                <span className={`recipe-art recipe-art-${index % 6}`}>
                  <span className="recipe-art-emoji" aria-hidden="true">
                    {DISHES[index % DISHES.length]}
                  </span>
                  <span className="recipe-number">REZEPT {String(index + 1).padStart(2, '0')}</span>
                  <span className="card-arrow" aria-hidden="true">↗</span>
                </span>
                <span className="recipe-card-content">
                  <span className="recipe-meta">
                    <span className="difficulty-label">{getDifficulty(recipe)}</span>
                    <span>·</span>
                    <span>{getMinutes(recipe) ?? '–'} Min.</span>
                  </span>
                  <strong className="recipe-title">{getTitle(recipe)}</strong>
                  <span className="recipe-card-footer">
                    <span>{getPortions(recipe) ?? '–'} Portionen</span>
                    <span className="view-recipe">Ansehen <span aria-hidden="true">→</span></span>
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-emoji" aria-hidden="true">{search ? '🔎' : '🍽️'}</span>
            <h3>{search ? 'Nichts gefunden' : 'Dein Rezeptbuch ist noch leer'}</h3>
            <p>
              {search
                ? 'Versuch es mit einem anderen Suchbegriff oder Filter.'
                : 'Lege dein erstes Rezept an und sammle deine Küchenlieblinge.'}
            </p>
            {!search && (
              <button className="button button-primary" onClick={() => setCreateOpen(true)}>
                Erstes Rezept anlegen
              </button>
            )}
          </div>
        )}
      </section>

      <footer className="page-footer">
        <span>kochzeit<span className="brand-period">.</span> <span>Mit Appetit gemacht.</span></span>
        <span>{recipeCount} {recipeCount === 1 ? 'Rezept' : 'Rezepte'} in deiner Sammlung</span>
      </footer>

      {(createOpen || selectedId !== null) && (
        <div className="overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeOverlays()
        }}>
          <section
            className={`dialog ${selectedId !== null ? 'detail-dialog' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
          >
            <button className="dialog-close" onClick={closeOverlays} aria-label="Schließen">×</button>
            {createOpen ? (
              <>
                <p className="eyebrow">NEU IN DEINER SAMMLUNG</p>
                <h2 id="dialog-title">Rezept anlegen</h2>
                <p className="dialog-intro">Ein paar Eckdaten – die Zutaten kannst du danach ergänzen.</p>
                <form className="form-stack" onSubmit={handleCreateRecipe}>
                  <label>
                    Rezeptname
                    <input name="titel" placeholder="z. B. Omas Apfelkuchen" required maxLength="120" />
                  </label>
                  <div className="form-row">
                    <label>
                      Zubereitungszeit (Min.)
                      <input name="minuten" type="number" min="1" required />
                    </label>
                    <label>
                      Portionen
                      <input name="portionen" type="number" min="1" required />
                    </label>
                  </div>
                  <label>
                    Schwierigkeit
                    <select name="schwierigkeit" defaultValue="Einfach" required>
                      <option>Einfach</option>
                      <option>Mittel</option>
                      <option>Anspruchsvoll</option>
                    </select>
                  </label>
                  {createError && <p className="form-error" role="alert">{createError}</p>}
                  <button className="button button-primary button-wide" disabled={savingRecipe}>
                    {savingRecipe ? 'Wird gespeichert …' : 'Rezept speichern'}
                  </button>
                </form>
              </>
            ) : (
              <>
                {detailLoading ? (
                  <div className="loading-state dialog-loading" role="status"><span className="loader" /> Rezept wird geladen …</div>
                ) : detailError && !detail ? (
                  <div className="notice notice-error" role="alert">{detailError}</div>
                ) : detail ? (
                  <>
                    <p className="eyebrow">AUS DEINER SAMMLUNG</p>
                    <h2 id="dialog-title">{getTitle(detail)}</h2>
                    <div className="detail-meta">
                      <span>⏱ {getMinutes(detail) ?? '–'} Min.</span>
                      <span>♧ {getPortions(detail) ?? '–'} Portionen</span>
                      <span>✦ {getDifficulty(detail)}</span>
                      {detail.kategorie && <span>⌂ {detail.kategorie}</span>}
                    </div>

                    <div className="ingredient-section">
                      <div className="detail-section-title">
                        <h3>Zutaten</h3>
                        <span>{detail.zutaten?.length || 0} Einträge</span>
                      </div>
                      {detail.zutaten?.length ? (
                        <ul className="ingredient-list">
                          {detail.zutaten.map((ingredient, index) => (
                            <li key={`${ingredient.name}-${index}`}>
                              <span className="ingredient-check" aria-hidden="true">✓</span>
                              <span>{ingredient.name}</span>
                              <span className="ingredient-amount">{ingredient.amount ?? ingredient.menge}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="muted-copy">Noch keine Zutaten hinzugefügt.</p>
                      )}
                    </div>

                    <form className="ingredient-form" onSubmit={handleAddIngredient}>
                      <h3>Zutat ergänzen</h3>
                      <div className="form-row ingredient-fields">
                        <label>
                          Zutat
                          <input
                            value={ingredientName}
                            onChange={(event) => setIngredientName(event.target.value)}
                            placeholder="z. B. Tomaten"
                            required
                          />
                        </label>
                        <label>
                          Menge
                          <input
                            value={ingredientAmount}
                            onChange={(event) => setIngredientAmount(event.target.value)}
                            placeholder="z. B. 2 Stück"
                            required
                          />
                        </label>
                      </div>
                      {ingredientError && <p className="form-error" role="alert">{ingredientError}</p>}
                      <button className="button button-dark button-wide" disabled={savingIngredient}>
                        {savingIngredient ? 'Wird ergänzt …' : 'Zutat hinzufügen'}
                      </button>
                    </form>

                    <details className="delete-section">
                      <summary>Rezept löschen</summary>
                      <p>Zum Löschen wird der API-Key benötigt. Er wird nicht gespeichert.</p>
                      <label>
                        API-Key
                        <input
                          type="password"
                          value={apiKey}
                          onChange={(event) => setApiKey(event.target.value)}
                          autoComplete="off"
                          placeholder="x-api-key"
                        />
                      </label>
                      <button className="button button-danger" onClick={handleDeleteRecipe} disabled={deleting}>
                        {deleting ? 'Wird gelöscht …' : 'Endgültig löschen'}
                      </button>
                    </details>
                  </>
                ) : null}
                {detailError && detail && <p className="form-error" role="alert">{detailError}</p>}
              </>
            )}
          </section>
        </div>
      )}
    </main>
  )
}

export default App

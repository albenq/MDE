import React, { useState, useCallback, useEffect, useRef } from 'react'
import { useT } from '../../i18n'

interface SearchOptions {
  query: string
  regex: boolean
  caseSensitive: boolean
}

interface SearchReplaceProps {
  onSearch: (opts: SearchOptions) => void
  onReplace: (opts: SearchOptions & { replace: string }) => void
  onReplaceAll: (opts: SearchOptions & { replace: string }) => void
  onSearchNext: () => void
  onSearchPrev: () => void
  onClose: () => void
  matchCount?: number
}

/**
 * 检查正则表达式是否有效
 */
function isValidRegex(pattern: string): boolean {
  try {
    new RegExp(pattern)
    return true
  } catch {
    return false
  }
}

export const SearchReplace: React.FC<SearchReplaceProps> = ({
  onSearch,
  onReplace,
  onReplaceAll,
  onSearchNext,
  onSearchPrev,
  onClose,
  matchCount = 0
}) => {
  const [query, setQuery] = useState('')
  const [replaceText, setReplaceText] = useState('')
  const [showReplace, setShowReplace] = useState(false)
  const [useRegex, setUseRegex] = useState(false)
  const [caseSensitive, setCaseSensitive] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const replaceInputRef = useRef<HTMLInputElement>(null)

  const t = useT()

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const getOptions = (): SearchOptions => ({
    query,
    regex: useRegex,
    caseSensitive
  })

  /** 执行搜索（复用当前状态） */
  const doSearch = useCallback(
    (q: string, reg: boolean, cs: boolean) => {
      if (q) onSearch({ query: q, regex: reg, caseSensitive: cs })
    },
    [onSearch]
  )

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value
      setQuery(value)
      if (value) {
        onSearch({ query: value, regex: useRegex, caseSensitive })
      }
    },
    [onSearch, useRegex, caseSensitive]
  )

  const handleRegexToggle = useCallback(() => {
    setUseRegex((prev) => {
      const next = !prev
      if (query) onSearch({ query, regex: next, caseSensitive })
      return next
    })
  }, [query, caseSensitive, onSearch])

  const handleCaseToggle = useCallback(() => {
    setCaseSensitive((prev) => {
      const next = !prev
      if (query) onSearch({ query, regex: useRegex, caseSensitive: next })
      return next
    })
  }, [query, useRegex, onSearch])

  const handleReplace = useCallback(() => {
    onReplace({ ...getOptions(), replace: replaceText })
  }, [query, replaceText, useRegex, caseSensitive, onReplace])

  const handleReplaceAll = useCallback(() => {
    onReplaceAll({ ...getOptions(), replace: replaceText })
  }, [query, replaceText, useRegex, caseSensitive, onReplaceAll])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        if (e.shiftKey) {
          onSearchPrev()
        } else {
          onSearchNext()
        }
      }
      if (e.key === 'Escape') {
        onClose()
      }
      if (e.key === 'Tab' && !e.shiftKey) {
        e.preventDefault()
        setShowReplace((prev) => {
          if (!prev) setTimeout(() => replaceInputRef.current?.focus(), 50)
          return !prev
        })
      }
    },
    [onSearchNext, onSearchPrev, onClose]
  )

  // 正则表达式无效警告
  const regexInvalid = useRegex && query.length > 0 && !isValidRegex(query)

  return (
    <div className="search-replace">
      <div className="search-replace-input-row">
        <div
          className="search-replace-input-wrapper"
          style={regexInvalid ? { borderColor: 'var(--status-error)' } : undefined}
        >
          <svg className="search-replace-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className="search-replace-input"
            placeholder={useRegex ? t('search.regexPlaceholder') : t('search.placeholder')}
            value={query}
            onChange={handleSearchChange}
            onKeyDown={handleKeyDown}
          />
          {query && !regexInvalid && matchCount > 0 && (
            <span className="search-replace-count">{t('search.matchCount', { count: matchCount })}</span>
          )}
          {query && !regexInvalid && matchCount === 0 && (
            <span className="search-replace-count" style={{ color: 'var(--status-warn)' }}>
              {t('search.noMatch')}
            </span>
          )}
          {regexInvalid && (
            <span className="search-replace-count" style={{ color: 'var(--status-error)' }}>
              {t('search.invalidRegex')}
            </span>
          )}
        </div>
        {/* 上一个/下一个 */}
        <button
          className="search-replace-toggle"
          onClick={onSearchPrev}
          title={t('search.prevMatch')}
          disabled={!query || matchCount === 0}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <button
          className="search-replace-toggle"
          onClick={onSearchNext}
          title={t('search.nextMatch')}
          disabled={!query || matchCount === 0}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
        {/* 正则切换 */}
        <button
          className={`search-replace-toggle ${useRegex ? 'active' : ''}`}
          onClick={handleRegexToggle}
          title={t('search.useRegex')}
          style={{ fontWeight: useRegex ? 700 : 400 }}
        >
          <code>.*</code>
        </button>
        {/* 大小写切换 */}
        <button
          className={`search-replace-toggle ${caseSensitive ? 'active' : ''}`}
          onClick={handleCaseToggle}
          title={t('search.caseSensitive')}
          style={{ fontWeight: caseSensitive ? 700 : 400 }}
        >
          Aa
        </button>
        <button
          className="search-replace-toggle"
          onClick={() => {
            setShowReplace((prev) => {
              if (!prev) setTimeout(() => replaceInputRef.current?.focus(), 50)
              return !prev
            })
          }}
          title={t('search.replaceToggle')}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="16 3 21 3 21 8" />
            <line x1="4" y1="20" x2="21" y2="3" />
            <polyline points="21 16 21 21 16 21" />
            <line x1="15" y1="15" x2="21" y2="21" />
            <line x1="4" y1="4" x2="9" y2="9" />
          </svg>
        </button>
        <button className="search-replace-close" onClick={onClose} title={t('search.close')}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {showReplace && (
        <div className="search-replace-input-row">
          <div className="search-replace-input-wrapper">
            <svg className="search-replace-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="16 3 21 3 21 8" />
              <line x1="4" y1="20" x2="21" y2="3" />
              <polyline points="21 16 21 21 16 21" />
              <line x1="15" y1="15" x2="21" y2="21" />
              <line x1="4" y1="4" x2="9" y2="9" />
            </svg>
            <input
              ref={replaceInputRef}
              type="text"
              className="search-replace-input"
              placeholder={useRegex ? t('search.regexReplacePlaceholder') : t('search.replacePlaceholder')}
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleReplace()
                if (e.key === 'Escape') onClose()
              }}
            />
          </div>
          <button className="search-replace-action-btn" onClick={handleReplace} title={t('search.replace')}>
            {t('search.replace')}
          </button>
          <button className="search-replace-action-btn" onClick={handleReplaceAll} title={t('search.replaceAll')}>
            {t('search.replaceAllShort')}
          </button>
        </div>
      )}
    </div>
  )
}

import React, { useState, useCallback, useRef, useEffect } from 'react'

interface SplitPaneProps {
  left: React.ReactNode
  right: React.ReactNode
  defaultRatio?: number
  minRatio?: number
  maxRatio?: number
  direction?: 'horizontal' | 'vertical'
  leftHidden?: boolean
  rightHidden?: boolean
}

export const SplitPane: React.FC<SplitPaneProps> = ({
  left,
  right,
  defaultRatio = 0.5,
  minRatio = 0.2,
  maxRatio = 0.8,
  direction = 'horizontal',
  leftHidden = false,
  rightHidden = false
}) => {
  const [ratio, setRatio] = useState(defaultRatio)
  const [isDragging, setIsDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || !containerRef.current) return

      const rect = containerRef.current.getBoundingClientRect()
      let newRatio: number

      if (direction === 'horizontal') {
        newRatio = (e.clientX - rect.left) / rect.width
      } else {
        newRatio = (e.clientY - rect.top) / rect.height
      }

      newRatio = Math.max(minRatio, Math.min(maxRatio, newRatio))
      setRatio(newRatio)
    },
    [isDragging, direction, minRatio, maxRatio]
  )

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove)
      document.addEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize'
      document.body.style.userSelect = 'none'
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
  }, [isDragging, handleMouseMove, handleMouseUp, direction])

  if (leftHidden && !rightHidden) {
    return <div className="split-pane-single">{right}</div>
  }

  if (rightHidden && !leftHidden) {
    return <div className="split-pane-single">{left}</div>
  }

  if (leftHidden && rightHidden) {
    return null
  }

  const isHorizontal = direction === 'horizontal'

  return (
    <div
      ref={containerRef}
      className={`split-pane ${isHorizontal ? 'split-pane-horizontal' : 'split-pane-vertical'}`}
      style={{ '--split-ratio': ratio } as React.CSSProperties}
    >
      <div className="split-pane-left" style={{ [isHorizontal ? 'width' : 'height']: `${ratio * 100}%` }}>
        {left}
      </div>
      <div
        className={`split-pane-divider ${isDragging ? 'dragging' : ''}`}
        onMouseDown={handleMouseDown}
      />
      <div className="split-pane-right" style={{ [isHorizontal ? 'width' : 'height']: `${(1 - ratio) * 100}%` }}>
        {right}
      </div>
    </div>
  )
}

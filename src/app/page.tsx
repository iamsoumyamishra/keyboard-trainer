"use client"

import React, { useEffect, useState, useCallback } from "react"
import "@/assets/css/style.css"
import shuffleArray from "./utils/shuffleArray"
import calcSpeed from "./utils/speed"

const Page = () => {
  const [words, setWords] = useState("")
  const [wordsList, setWordsList] = useState<any>([])
  const [wordsTyped, setWordsTyped] = useState("")

  const [startTime, setStartTime] = useState(0)
  const [endTime, setEndTime] = useState(0)
  const [speed, setSpeed] = useState(0)
  const [accuracy, setAccuracy] = useState(100)
  const [score, setScore] = useState(0)

  const [roundStats, setRoundStats] = useState({ totalKeys: 0, errorKeys: 0 })
  const [lastRoundStats, setLastRoundStats] = useState({ totalKeys: 0, errorKeys: 0 })

  const [wordsTypedInCorrect, setWordsTypedInCorrect] = useState<number[]>([])
  const [isTraining, setIsTraining] = useState(false)
  const [isLoading, setLoading] = useState(true)
  const [isLoaded, setIsLoaded] = useState(false) 

  const [lastRoundWords, setLastRoundWords] = useState(0)
  const [lastRoundTime, setLastRoundTime] = useState({ start: 0, end: 0 })

  const [letters, setLetters] = useState({
    unlocked: ["E", "N", "I", "A", "R", "L"],
    locked: ["T", "O", "S", "D", "Y", "C", "G", "H", "P", "M", "K", "B", "W", "F", "Z", "V", "X", "Q", "J"],
  })

  const [level, setLevel] = useState({
    unlockedLetters: 6,
    round: 1,
  })

  useEffect(() => {
    const savedData = localStorage.getItem("typing-game-progress")
    if (savedData) {
      try {
        const parsed = JSON.parse(savedData)
        if (parsed.level) setLevel(parsed.level)
        if (parsed.letters) setLetters(parsed.letters)
        if (parsed.score) setScore(parsed.score)
        if (parsed.speed) setSpeed(parsed.speed)
        if (parsed.accuracy) setAccuracy(parsed.accuracy)
      } catch (e) {
        console.error("Failed to load save data", e)
      }
    }
    setIsLoaded(true)
  }, [])

  useEffect(() => {
    if (!isLoaded) return
    const stateToSave = { level, letters, score, speed, accuracy }
    localStorage.setItem("typing-game-progress", JSON.stringify(stateToSave))
  }, [level, letters, score, speed, accuracy, isLoaded])

  useEffect(() => {
    fetch("/api/get-words")
      .then(res => res.json())
      .then(res => {
        setWordsList(res)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    if (!wordsList.words) return
    const targetIndex = Math.min(level.unlockedLetters, Object.keys(wordsList.words).length)
    const newWords = shuffleArray(wordsList.words[targetIndex] || []).join(" ")
    setWords(newWords)
  }, [level.unlockedLetters, wordsList])

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!isTraining) return

      const key = event.key
      if (key.length !== 1) return

      const expected = words[0]
      if (!expected) return

      let currentTotalKeys = roundStats.totalKeys
      let currentErrorKeys = roundStats.errorKeys

      if (wordsTyped.length === 0) {
        setStartTime(Date.now())
        setLastRoundTime(prev => ({ ...prev, start: Date.now() }))
        currentTotalKeys = 0
        currentErrorKeys = 0
      }

      const isCorrect = key.toLowerCase() === expected.toLowerCase()

      currentTotalKeys += 1
      if (!isCorrect) currentErrorKeys += 1

      setRoundStats({ totalKeys: currentTotalKeys, errorKeys: currentErrorKeys })

      if (isCorrect) {
        setWordsTyped(prev => prev + expected)
        setWords(prev => prev.slice(1))
      } else {
        setWordsTypedInCorrect(prev => [...prev, wordsTyped.length])
      }
    },
    [isTraining, words, wordsTyped, roundStats]
  )

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleKeyDown])

  useEffect(() => {
    if (!isTraining) return
    if (words.length !== 0) return
    if (!wordsList.words) return

    const etime = Date.now()
    setEndTime(etime)
    setLastRoundTime(prev => ({ ...prev, end: etime }))
    setLastRoundStats(roundStats)

    setLevel(prev => {
      if (prev.round >= 2) {
        setLetters(curr => {
          const [newLetter, ...remainingLocked] = curr.locked
          if (!newLetter) return curr 
          return { unlocked: [...curr.unlocked, newLetter], locked: remainingLocked }
        })
        const nextLevel = { unlockedLetters: prev.unlockedLetters + 1, round: 1 }
        const newWords = shuffleArray(wordsList.words[nextLevel.unlockedLetters] || []).join(" ")
        setWords(newWords)
        return nextLevel
      } else {
        const nextLevel = { unlockedLetters: prev.unlockedLetters, round: prev.round + 1 }
        const newWords = shuffleArray(wordsList.words[nextLevel.unlockedLetters] || []).join(" ")
        setWords(newWords)
        return nextLevel
      }
    })

    setLastRoundWords(wordsTyped.split(" ").length)
    setWordsTyped("")
    setWordsTypedInCorrect([])
    
  }, [words, isTraining, wordsList])

  useEffect(() => {
    const { start, end } = lastRoundTime
    if (end > start) {
      const newSpeed = calcSpeed(lastRoundWords, start, end)
      setSpeed(newSpeed)

      const total = lastRoundStats.totalKeys
      const errors = lastRoundStats.errorKeys
      const finalAccuracy = total > 0 ? (total - errors) / total : 0
      
      setAccuracy(Math.round(finalAccuracy * 100))
      const calculatedScore = Math.round(newSpeed * finalAccuracy * 10)
      setScore(calculatedScore)
    }
  }, [lastRoundTime, lastRoundWords, lastRoundStats])

  const startTraining = () => {
    setIsTraining(true)
    setScore(0) 
    setAccuracy(100)
    setSpeed(0)
    setRoundStats({ totalKeys: 0, errorKeys: 0 })
  }

  const renderWords = () => {
    const fullText = wordsTyped + words
    const splitWords = fullText.split(" ")
    
    let globalIndex = 0

    return splitWords.map((word, wordIndex) => {
      const wordStartIndex = globalIndex

      globalIndex += word.length + 1

      return (
        <div key={wordIndex} className="flex items-center mr-2 mb-2">

          {word.split("").map((letter, charRelativeIndex) => {
            const currentTotalIndex = wordStartIndex + charRelativeIndex
            const isTyped = currentTotalIndex < wordsTyped.length
            const isError = wordsTypedInCorrect.includes(currentTotalIndex)

            let className = "px-0.5 "
            if (isTyped) {
              className += isError ? "text-red-400" : "text-gray-300"
            } else {
              className += "text-gray-300 opacity-60"
            }

            return <span key={charRelativeIndex} className={className}>{letter}</span>
          })}

          {wordIndex < splitWords.length - 1 && (
            (() => {
              const spaceIndex = wordStartIndex + word.length
              const isTyped = spaceIndex < wordsTyped.length
              const isError = wordsTypedInCorrect.includes(spaceIndex)

              let spaceClass = "px-0.5 "
              if (isTyped) {
                spaceClass += isError ? "text-red-400" : "text-gray-300"
              } else {
                spaceClass += "text-gray-300 opacity-60"
              }
              return <span className={spaceClass}>·</span>
            })()
          )}
        </div>
      )
    })
  }

  return (
    <div className="flex flex-col h-screen w-full bg-[#343434] text-white items-center">
      <div className="details px-2 mt-30 mb-20 py-3 min-w-100 border border-[#404040]">
        <div className="metrics flex gap-20">
          <span>Metrics:</span>
          <span className="w-20">Speed: <span className="text-[#afafaf]">{speed}</span></span>
          <span className="w-30">Accuracy: <span className="text-[#afafaf]">{accuracy}%</span></span> 
          <span className="w-20">Score: <span className="text-[#afafaf]">{score}</span></span>
        </div>

        <div className="all-keys">
          <div className="flex flex-wrap">
            <span className="mr-3">All keys:</span>
            {letters.unlocked.map(letter => (
              <div key={letter} className="w-5 h-3 text-[12px] bg-[#1ca15c] text-center m-0.5 pb-5">{letter}</div>
            ))}
            {letters.locked.map(letter => (
              <div key={letter} className="w-5 h-3 text-[12px] bg-[#505050] text-center m-0.5 pb-5">{letter}</div>
            ))}
          </div>
        </div>
      </div>

      {!isLoading && (
        <div className="words flex justify-center text-center w-full">
          <div
            onClick={startTraining}
            className="flex flex-wrap text-2xl border border-transparent py-6 px-3 hover:border-[#404040] cursor-pointer caret-transparent max-w-150 justify-center"
          >
            {renderWords()}
          </div>
        </div>
      )}
    </div>
  )
}

export default Page
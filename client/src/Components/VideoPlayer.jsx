import { useParams } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import Home from './Home'

function VideoPlayer () {
  const { id } = useParams()

  // Video data from backend
  const [Data, setData] = useState({})

  // Ad control state
  const [showAd, setShowAd] = useState(false) // whether ad overlay is visible
  const [adType, setAdType] = useState('pre') // "pre" | "mid" | "post"
  const [resumeTime, setResumeTime] = useState(0) // where to resume main video after mid-roll

  // Mid-roll scheduling
  const [midRollTimes, setMidRollTimes] = useState([]) // array of seconds when mid ads should play
  const [midRollCount, setMidRollCount] = useState(0) // how many mid ads already shown

  // Ad UI state
  const [adTimer, setAdTimer] = useState(5) // countdown timer (seconds)
  const [skipAvailable, setSkipAvailable] = useState(false) // when true, show skip button

  // Refs
  const mainVideoRef = useRef(null)
  const adVideoRef = useRef(null)

  // Dummy ad source
  const adSrc = '/ads/dummy-ad.mp4'

  // Fetch video data when id changes
  useEffect(() => {
    async function fetchvideos () {
      try {
        const res = await fetch(`http://localhost:5001/videos/${id}`)
        const data = await res.json()
        document.title = data.title || 'Video Player'
        setData(data)

        // Reset mid-roll state for new video
        setMidRollTimes([])
        setMidRollCount(0)
        setResumeTime(0)

        // Show PRE-ROLL ad
        setAdType('pre')
        setShowAd(true)

        // Small delay so ad video ref exists in DOM before play()
        setTimeout(() => {
          if (adVideoRef.current) {
            adVideoRef.current.currentTime = 0
            adVideoRef.current.play().catch(() => {})
          }
        }, 300)
      } catch (err) {
        console.error('Failed to fetch video:', err)
      }
    }

    fetchvideos()
  }, [id])

  // When main video metadata is loaded, calculate mid-roll times
  const handleLoadedMetadata = () => {
    const videoEl = mainVideoRef.current
    if (!videoEl) return

    const duration = videoEl.duration
    if (!duration || isNaN(duration)) return

    const MID_ROLL_AD_COUNT = 3

    // If the video is too short, you could reduce ads, but here we always target 3
    const interval = duration / (MID_ROLL_AD_COUNT + 1)

    const times = []
    for (let i = 1; i <= MID_ROLL_AD_COUNT; i++) {
      times.push(Math.floor(interval * i)) // seconds
    }

    setMidRollTimes(times)
    setMidRollCount(0)
    setResumeTime(0)
  }

  // Global ad countdown + skip logic whenever an ad is showing
  useEffect(() => {
    let intervalId

    if (showAd) {
      // Reset timer each time a new ad starts
      setAdTimer(5)
      setSkipAvailable(false)

      intervalId = setInterval(() => {
        setAdTimer(prev => {
          if (prev <= 1) {
            clearInterval(intervalId)
            setSkipAvailable(true)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }

    return () => {
      if (intervalId) clearInterval(intervalId)
    }
  }, [showAd])

  // Called repeatedly while main video plays
  const handleTimeUpdate = () => {
    const videoEl = mainVideoRef.current
    if (!videoEl) return

    // Don't schedule mid-roll while an ad is visible
    if (showAd) return

    const currentSec = Math.floor(videoEl.currentTime || 0)

    // Play next mid-roll when we reach its time
    if (midRollCount < midRollTimes.length) {
      const nextAdTime = Math.floor(midRollTimes[midRollCount])

      if (currentSec >= nextAdTime) {
        setAdType('mid')
        setResumeTime(videoEl.currentTime) // precise resume time
        setMidRollCount(prev => prev + 1)

        videoEl.pause()
        setShowAd(true)

        setTimeout(() => {
          if (adVideoRef.current) {
            adVideoRef.current.currentTime = 0
            adVideoRef.current.play().catch(() => {})
          }
        }, 300)
      }
    }
  }

  // When main movie finishes → POST-ROLL ad
  const handleMainEnded = () => {
    // If an ad is already showing for some reason, don't start another
    if (showAd) return

    setAdType('post')
    setShowAd(true)

    setTimeout(() => {
      if (adVideoRef.current) {
        adVideoRef.current.currentTime = 0
        adVideoRef.current.play().catch(() => {})
      }
    }, 300)
  }

  // When an ad video finishes naturally
  const handleAdEnded = () => {
    setShowAd(false)

    const mainEl = mainVideoRef.current
    if (!mainEl) return

    if (adType === 'mid') {
      // Resume from where we paused
      mainEl.currentTime = resumeTime
    }

    if (adType !== 'post') {
      // For PRE and MID we continue playback
      mainEl.play().catch(() => {})
    }
    // For POST, we do nothing (movie already ended)
  }

  // When user clicks Skip Ad
  const handleSkipAd = () => {
    if (adVideoRef.current) {
      adVideoRef.current.pause()
      adVideoRef.current.currentTime = 0
    }
    handleAdEnded()
  }

  return (
    <div>
      <h2 className='bg-amber-300 w-fit rounded-2xl p-2'>
        Title : {Data.title}
      </h2>

      {/* MAIN VIDEO + AD OVERLAY */}
      <div className='relative w-full h-screen bg-black overflow-hidden'>
        {/* Main movie player (always mounted, hidden while ad shows) */}
        <video
          ref={mainVideoRef}
          src={Data.videoUrl}
          className='w-full h-full'
          controls
          style={{ display: showAd ? 'none' : 'block' }}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleMainEnded}
        />

        {/* AD OVERLAY */}
        {showAd && (
          <div className='absolute inset-0 z-50 flex justify-center items-center bg-black'>
            <video
              ref={adVideoRef}
              src={adSrc}
              className='w-full h-full'
              controls
              autoPlay
              onEnded={handleAdEnded}
            />

            {/* "Ad playing" label */}
            <div className='absolute top-2 left-2 text-white bg-black/70 px-3 py-1 rounded-lg text-sm'>
              Ad playing
            </div>

            {/* Countdown / Skip indicator */}
            <div className='absolute top-2 right-2 text-white bg-black/70 px-3 py-1 rounded-lg text-sm'>
              {skipAvailable ? 'You can skip this ad' : `Ad: ${adTimer}s`}
            </div>

            {/* Skip button (after 5s) */}
            {skipAvailable && (
              <button
                onClick={handleSkipAd}
                className='absolute bottom-5 right-5 bg-white text-black px-4 py-2 rounded-lg font-bold shadow-lg'
              >
                Skip Ad
              </button>
            )}
          </div>
        )}
      </div>

      <h1 className='bg-green-400 p-3 text-center text-2xl font-bold'>
        Recommended videos
      </h1>
      <Home />
    </div>
  )
}

export default VideoPlayer

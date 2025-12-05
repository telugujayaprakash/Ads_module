import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

function Home () {
  const [videos, setvideos] = useState([])

  useEffect(() => {
    async function fetchvideos () {
      const res = await fetch('http://localhost:5001/videos')
      const data = await res.json()
      setvideos(data)
    }
    fetchvideos()
  }, [])

  return (
    <>
      <div className='w-full flex items-center justify-center h-auto'>
        <div className='group rounded-xl p-2.5 grid md:gap-1.5 md:grid-cols-3 gap-20'>
          {videos &&
            videos.length > 0 &&
            videos.map((video, index) => {
              return (
                <Link
                  to={`/${video.id}`}
                  state={{ link: video.videoUrl }}
                  key={index}
                >
                  <div className='rounded-3xl bg-white shadow-lg m-5 hover:scale-105 transform duration-200 hover:outline-5 hover:outline-pink-200'>
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      className='rounded-xl w-full h-65 relative z-10 shadow-lg '
                    />
                    <h1 className='text-center'>{video.title}</h1>
                  </div>
                </Link>
              )
            })}
        </div>
      </div>
    </>
  )
}

export default Home

import Home from './Components/Home'
import VideoPlayer from './Components/VideoPlayer'
import { BrowserRouter, Routes, Route } from 'react-router-dom'

function App () {
  return (
    <>
      <h1 className='p-5 text-center text-2xl border-2 mb-10'>
        Select Movie to watch
      </h1>
      <BrowserRouter>
        <Routes>
          <Route path='/' element={<Home />} />
          <Route path='/:id' element={<VideoPlayer />} />
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App

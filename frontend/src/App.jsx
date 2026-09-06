import { useEffect } from 'react'
import Home from './pages/Home'
import getCurrentUser from './features/getCurrentUser'
import { useDispatch } from 'react-redux'
import { setUserdata } from './redux/userSlice'

function App() {
  const dispatch = useDispatch()

  useEffect(() => {
    const getUser = async () => {
      const data = await getCurrentUser()
      // Dispatched even when null so authChecked flips and the shell can
      // decide between the login screen and the app.
      dispatch(setUserdata(data))
    }
    getUser()
  }, [dispatch])

  return <Home />
}

export default App

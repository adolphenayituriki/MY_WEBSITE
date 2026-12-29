// Runs the API as a normal server, for hosts such as Render (npm start)
import app from './app.js'

const port = process.env.PORT || 3000
app.listen(port, '0.0.0.0', (err) => {
  if (err) throw err
  console.log(`API running on port ${port}`)
})

import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { createServer } from 'http'
import { Server } from 'socket.io'
import type { ServerToClientEvents, ClientToServerEvents } from '../shared/types.js'
import { setupSocketIO } from './socket.js'
import * as store from './store.js'

dotenv.config()

const app = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

const httpServer = createServer(app)

const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
})

setupSocketIO(io)

app.get('/api/room/:roomId', (req: Request, res: Response): void => {
  const room = store.getRoom(req.params.roomId)
  if (!room) {
    res.status(404).json({ success: false, error: 'Room not found' })
    return
  }
  res.status(200).json({
    success: true,
    room: {
      id: room.id,
      locked: room.locked,
      createdAt: room.createdAt,
    },
  })
})

app.use(
  '/api/health',
  (req: Request, res: Response, next: NextFunction): void => {
    res.status(200).json({
      success: true,
      message: 'ok',
    })
  },
)

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export { httpServer, io }
export default app

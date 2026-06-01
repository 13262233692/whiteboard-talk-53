import { Router, type Request, type Response } from 'express'

const router = Router()

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  res.status(200).json({ success: true })
})

export default router

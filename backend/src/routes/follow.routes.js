import { Router } from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  followUserController,
  unfollowUserController,
  getFollowersController,
  getFollowingController,
} from '../controllers/follow.controller.js';

const router = Router();

router.use(authenticate);

router.post('/:userId/follow', followUserController);
router.delete('/:userId/follow', unfollowUserController);
router.get('/:userId/followers', getFollowersController);
router.get('/:userId/following', getFollowingController);

export default router;

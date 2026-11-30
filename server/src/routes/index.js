import express from 'express';

import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import mediaRoutes from './media.routes.js';
import houseRoutes from './house.routes.js';
import projectRoutes from './project.routes.js';
import leadRoutes from './lead.routes.js';
import subscriberRoutes from './subscriber.routes.js';
import calculatorRoutes from './calculator.routes.js';
import settingRoutes from './setting.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import docsRoutes from './docs.routes.js';

import { crudRouter } from './crudRouter.js';
import {
  serviceController,
  equipmentController,
  postController,
  categoryController,
  eventController,
  clientController,
  testimonialController,
  teamController,
  locationController,
  pageController,
  bannerTagController,
  trainingMaterialController,
  museumProjectController,
} from '../controllers/resources.js';

const router = express.Router();

router.get('/health', (req, res) =>
  res.json({ success: true, message: 'API is running', timestamp: new Date().toISOString() })
);

// interactive API documentation
router.use('/docs', docsRoutes);

// auth & admin
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/media', mediaRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/settings', settingRoutes);

// home sales
router.use('/houses', houseRoutes);
router.use('/calculator', calculatorRoutes);

// industrial
router.use('/projects', projectRoutes);
router.use('/services', crudRouter(serviceController));
router.use('/equipment', crudRouter(equipmentController));

// shared content
router.use('/posts', crudRouter(postController));
router.use('/categories', crudRouter(categoryController));
router.use('/events', crudRouter(eventController));
router.use('/clients', crudRouter(clientController));
router.use('/testimonials', crudRouter(testimonialController));
router.use('/team', crudRouter(teamController));
router.use('/locations', crudRouter(locationController));
router.use('/pages', crudRouter(pageController));
router.use('/banner-tags', crudRouter(bannerTagController));
router.use('/training-materials', crudRouter(trainingMaterialController));
router.use('/museum-projects', crudRouter(museumProjectController));

// forms
router.use('/leads', leadRoutes);
router.use('/subscribers', subscriberRoutes);

export default router;

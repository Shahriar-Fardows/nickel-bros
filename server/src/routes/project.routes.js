import { optionalAuth } from '../middlewares/auth.js';
import { projectController } from '../controllers/project.controller.js';
import { crudRouter } from './crudRouter.js';

const router = crudRouter(projectController, {
  beforeParam: (r) => {
    r.get('/flagship', optionalAuth, projectController.getFlagship);
    r.get('/facets', optionalAuth, projectController.getFacets);
  },
});

export default router;

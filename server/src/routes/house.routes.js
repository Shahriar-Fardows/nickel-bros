import { optionalAuth } from '../middlewares/auth.js';
import { houseController } from '../controllers/house.controller.js';
import { crudRouter } from './crudRouter.js';

const router = crudRouter(houseController, {
  beforeParam: (r) => {
    r.get('/map', optionalAuth, houseController.getMapPins);
    r.get('/filters', optionalAuth, houseController.getFilterOptions);
    r.patch('/:id/view', houseController.trackView);
  },
});

export default router;

import { factory } from './factory.js';
import Service from '../models/Service.js';
import Equipment from '../models/Equipment.js';
import Post from '../models/Post.js';
import Category from '../models/Category.js';
import Event from '../models/Event.js';
import Client from '../models/Client.js';
import Testimonial from '../models/Testimonial.js';
import TeamMember from '../models/TeamMember.js';
import Location from '../models/Location.js';
import Page from '../models/Page.js';
import DeliveryZone from '../models/DeliveryZone.js';
import BannerTag from '../models/BannerTag.js';
import TrainingMaterial from '../models/TrainingMaterial.js';
import MuseumProject from '../models/MuseumProject.js';

/**
 * Resources whose API is plain CRUD. Anything needing custom behaviour
 * (houses, projects, leads, media, ...) lives in its own controller file.
 */
export const serviceController = factory(Service, {
  searchFields: ['title.en', 'title.fr', 'shortDescription.en'],
  populate: { path: 'parent', select: 'title slug' },
});

export const equipmentController = factory(Equipment, {
  searchFields: ['title.en', 'category'],
});

export const postController = factory(Post, {
  searchFields: ['title.en', 'excerpt.en', 'tags'],
  populate: [
    { path: 'category', select: 'title slug' },
    { path: 'author', select: 'name avatar' },
  ],
});

export const categoryController = factory(Category, {
  searchFields: ['title.en'],
  publicFilter: { isActive: true },
});

export const eventController = factory(Event, {
  searchFields: ['title.en', 'excerpt.en'],
  populate: { path: 'relatedProject', select: 'title slug' },
});

export const clientController = factory(Client, {
  searchFields: ['name'],
});

export const testimonialController = factory(Testimonial, {
  searchFields: ['authorName', 'company', 'quote.en'],
});

export const teamController = factory(TeamMember, {
  searchFields: ['name', 'position.en', 'department'],
});

export const locationController = factory(Location, {
  searchFields: ['name', 'address.city', 'phone'],
});

export const pageController = factory(Page, {
  searchFields: ['title.en', 'slug', 'path'],
  // The Website Pages screen shows who last touched each page.
  populate: { path: 'updatedBy', select: 'name' },
});

export const deliveryZoneController = factory(DeliveryZone, {
  searchFields: ['name', 'code'],
  publicFilter: { isActive: true },
});

export const bannerTagController = factory(BannerTag, {
  searchFields: ['title.en', 'slug'],
  publicFilter: { isActive: true },
});

export const trainingMaterialController = factory(TrainingMaterial, {
  searchFields: ['title.en', 'description.en'],
});

export const museumProjectController = factory(MuseumProject, {
  searchFields: ['title.en', 'description.en', 'authorName', 'tags'],
  populate: [
    { path: 'category', select: 'title slug' },
    { path: 'author', select: 'name avatar' },
  ],
});

import { responseSchema, requestSchema } from './schemaFromModel.js';

import User from '../models/User.js';
import Media from '../models/Media.js';
import House from '../models/House.js';
import Project from '../models/Project.js';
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
import Lead from '../models/Lead.js';
import Subscriber from '../models/Subscriber.js';
import Setting from '../models/Setting.js';
import DeliveryZone from '../models/DeliveryZone.js';
import BannerTag from '../models/BannerTag.js';
import TrainingMaterial from '../models/TrainingMaterial.js';
import MuseumProject from '../models/MuseumProject.js';

/** Model -> the resource path it is exposed under. */
export const MODELS = {
  User: { model: User, path: 'users' },
  Media: { model: Media, path: 'media' },
  House: { model: House, path: 'houses' },
  Project: { model: Project, path: 'projects' },
  Service: { model: Service, path: 'services' },
  Equipment: { model: Equipment, path: 'equipment' },
  Post: { model: Post, path: 'posts' },
  Category: { model: Category, path: 'categories' },
  Event: { model: Event, path: 'events' },
  Client: { model: Client, path: 'clients' },
  Testimonial: { model: Testimonial, path: 'testimonials' },
  TeamMember: { model: TeamMember, path: 'team' },
  Location: { model: Location, path: 'locations' },
  Page: { model: Page, path: 'pages' },
  Lead: { model: Lead, path: 'leads' },
  Subscriber: { model: Subscriber, path: 'subscribers' },
  Setting: { model: Setting, path: 'settings' },
  DeliveryZone: { model: DeliveryZone, path: 'calculator/admin/zones' },
  BannerTag: { model: BannerTag, path: 'banner-tags' },
  TrainingMaterial: { model: TrainingMaterial, path: 'training-materials' },
  MuseumProject: { model: MuseumProject, path: 'museum-projects' },
};

const modelSchemas = () => {
  const schemas = {};
  Object.entries(MODELS).forEach(([name, { model }]) => {
    schemas[name] = responseSchema(model);
    schemas[name + 'Input'] = requestSchema(model);
  });
  return schemas;
};

export const components = {
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description:
        'Access token from POST /auth/login. Send it as the Authorization header. ' +
        'It expires in 15 minutes — call POST /auth/refresh for a new one.',
    },
  },

  schemas: {
    ...modelSchemas(),

    Meta: {
      type: 'object',
      properties: {
        total: { type: 'integer', example: 42 },
        page: { type: 'integer', example: 1 },
        limit: { type: 'integer', example: 20 },
        totalPages: { type: 'integer', example: 3 },
      },
    },

    Error: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Validation failed' },
        errors: {
          type: 'array',
          nullable: true,
          items: {
            type: 'object',
            properties: {
              field: { type: 'string', example: 'email' },
              message: { type: 'string', example: 'A valid email is required' },
            },
          },
        },
      },
    },

    Estimate: {
      type: 'object',
      properties: {
        zone: {
          type: 'object',
          nullable: true,
          description: 'null when no published rate covers the destination',
          properties: {
            code: { type: 'string', example: 'bc-vancouver-island' },
            name: { type: 'string', example: 'Vancouver Island' },
          },
        },
        house: { type: 'object', nullable: true },
        inputs: {
          type: 'object',
          properties: {
            squareFeet: { type: 'number' },
            stories: { type: 'number' },
            distanceKm: { type: 'number', nullable: true },
            surcharges: { type: 'array', items: { type: 'string' } },
          },
        },
        breakdown: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              key: { type: 'string', example: 'base' },
              label: { type: 'string', example: 'Base move fee' },
              amount: { type: 'number', example: 32000 },
            },
          },
        },
        delivery: {
          type: 'object',
          nullable: true,
          properties: {
            low: { type: 'number', example: 41250 },
            estimate: { type: 'number', example: 55000 },
            high: { type: 'number', example: 68750 },
            currency: { type: 'string', example: 'CAD' },
          },
        },
        totalWithHouse: { type: 'object', nullable: true },
        exclusions: { type: 'array', items: { type: 'object' } },
        contactSales: { type: 'boolean', example: true },
        disclaimer: { type: 'string' },
      },
    },

    DashboardStats: {
      type: 'object',
      properties: {
        counts: {
          type: 'object',
          properties: {
            houses: { type: 'integer' },
            housesAvailable: { type: 'integer' },
            projects: { type: 'integer' },
            posts: { type: 'integer' },
            leads: { type: 'integer' },
            newLeads: { type: 'integer' },
            subscribers: { type: 'integer' },
            upcomingEvents: { type: 'integer' },
          },
        },
        leadsByType: { type: 'array', items: { type: 'object' } },
        recentLeads: { type: 'array', items: { $ref: '#/components/schemas/Lead' } },
      },
    },
  },

  parameters: {
    page: {
      name: 'page',
      in: 'query',
      schema: { type: 'integer', minimum: 1, default: 1 },
      description: 'Page number',
    },
    limit: {
      name: 'limit',
      in: 'query',
      schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      description: 'Items per page (max 100)',
    },
    sort: {
      name: 'sort',
      in: 'query',
      schema: { type: 'string', default: '-createdAt' },
      description: 'Comma separated fields, minus prefix for descending. Example: -createdAt,price',
    },
    fields: {
      name: 'fields',
      in: 'query',
      schema: { type: 'string' },
      description: 'Comma separated projection. Example: title,slug,price',
    },
    search: {
      name: 'search',
      in: 'query',
      schema: { type: 'string' },
      description: 'Case-insensitive match across this resource search fields',
    },
    status: {
      name: 'status',
      in: 'query',
      schema: { type: 'string', enum: ['draft', 'published', 'archived'] },
      description: 'Admin only — unauthenticated requests always get published records',
    },
    idOrSlug: {
      name: 'id',
      in: 'path',
      required: true,
      schema: { type: 'string' },
      description: 'MongoDB ObjectId or slug',
    },
    id: {
      name: 'id',
      in: 'path',
      required: true,
      schema: { type: 'string' },
      description: 'MongoDB ObjectId',
    },
  },

  responses: {
    BadRequest: {
      description: 'Validation failed or malformed input',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
    Unauthorized: {
      description: 'Missing, invalid or expired access token',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
    Forbidden: {
      description: 'Authenticated, but this role is not allowed to do this',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
    NotFound: {
      description: 'Resource does not exist',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
    Conflict: {
      description: 'A record with this unique value already exists',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
    TooManyRequests: {
      description: 'Rate limit exceeded',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
    },
  },
};

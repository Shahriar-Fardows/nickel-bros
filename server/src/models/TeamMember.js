import mongoose from 'mongoose';
import { localized, localizedRich } from '../utils/localized.js';
import { baseContentFields, baseSchemaOptions, fileSchema } from './shared.js';

const teamMemberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    position: localized({ required: true }),
    department: { type: String, trim: true, index: true },
    bio: localizedRich(),
    photo: { type: fileSchema },
    email: { type: String, lowercase: true, trim: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    linkedin: { type: String, default: '' },
    ...baseContentFields,
  },
  baseSchemaOptions
);

export default mongoose.model('TeamMember', teamMemberSchema);

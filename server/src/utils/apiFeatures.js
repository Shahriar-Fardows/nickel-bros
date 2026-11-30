const EXCLUDED = ['page', 'limit', 'sort', 'fields', 'search', 'lang'];

/**
 * Chainable query builder for list endpoints.
 * Supports: ?price[gte]=100&sort=-createdAt&fields=title,slug&page=2&limit=20&search=house
 */
export class ApiFeatures {
  constructor(query, queryString, { searchFields = [] } = {}) {
    this.query = query;
    this.queryString = queryString;
    this.searchFields = searchFields;
    this.filterObject = {};
  }

  filter() {
    const queryObj = { ...this.queryString };
    EXCLUDED.forEach((key) => delete queryObj[key]);

    const parsed = JSON.parse(
      JSON.stringify(queryObj).replace(/\b(gte|gt|lte|lt|in|ne)\b/g, (match) => `$${match}`)
    );

    // "a,b" on an $in operator becomes ["a","b"]
    Object.values(parsed).forEach((value) => {
      if (value && typeof value === 'object' && typeof value.$in === 'string') {
        value.$in = value.$in.split(',');
      }
    });

    this.filterObject = { ...this.filterObject, ...parsed };
    this.query = this.query.find(parsed);
    return this;
  }

  search() {
    const term = this.queryString.search;
    if (term && this.searchFields.length) {
      const regex = { $regex: term, $options: 'i' };
      const or = { $or: this.searchFields.map((field) => ({ [field]: regex })) };
      this.filterObject = { ...this.filterObject, ...or };
      this.query = this.query.find(or);
    }
    return this;
  }

  sort() {
    const sortBy = this.queryString.sort
      ? this.queryString.sort.split(',').join(' ')
      : '-createdAt';
    this.query = this.query.sort(sortBy);
    return this;
  }

  limitFields() {
    if (this.queryString.fields) {
      this.query = this.query.select(this.queryString.fields.split(',').join(' '));
    } else {
      this.query = this.query.select('-__v');
    }
    return this;
  }

  paginate() {
    this.page = Math.max(Number(this.queryString.page) || 1, 1);
    this.limit = Math.min(Math.max(Number(this.queryString.limit) || 20, 1), 100);
    this.query = this.query.skip((this.page - 1) * this.limit).limit(this.limit);
    return this;
  }

  buildMeta(total) {
    return {
      total,
      page: this.page || 1,
      limit: this.limit || total,
      totalPages: this.limit ? Math.ceil(total / this.limit) : 1,
    };
  }
}

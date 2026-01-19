const BaseTenantRepository = require('./baseTenantRepository');
const UserEntity = require('../models/userEntity');

class UserRepository extends BaseTenantRepository {
  get entities() {
    return [UserEntity];
  }

  async findByEmail(email) {
    if (!email) return null;
    const repo = await this.getRepository(UserEntity);
    return repo.findOne({ where: { email, is_active: true } });
  }

  async findById(id) {
    if (!id) return null;
    const repo = await this.getRepository(UserEntity);
    return repo.findOne({ where: { id, is_active: true } });
  }
}

module.exports = UserRepository;

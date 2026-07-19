class CredentialResolver {
  constructor(usersData) {
    this.users = usersData?.users || [];
  }

  resolve(userRef) {
    if (!userRef) {
      throw new Error('userRef is required');
    }

    const user = this.users.find(u => u.id === userRef);
    if (!user) {
      throw new Error(`User not found: ${userRef}`);
    }

    let password = user.password;
    
    if (user.passwordRef) {
      const envValue = process.env[user.passwordRef];
      if (!envValue) {
        throw new Error(`Environment variable not set: ${user.passwordRef}`);
      }
      password = envValue;
    }

    return {
      username: user.username,
      password: password
    };
  }

  getAllUserIds() {
    return this.users.map(u => u.id);
  }
}

module.exports = { CredentialResolver };
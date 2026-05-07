class LoginPage {
    constructor(page) {
      this.page = page;
  
      this.email = page.getByPlaceholder('Email');
      this.password = page.getByPlaceholder('Password');
      this.loginBtn = page.getByRole('button', { name: 'Sign In' });
    }
  
    async open() {
      await this.page.goto('https://neomstaging.b2btravelclub.com/account/adminlogin');
    }
  
    async login(user, pass) {
      const finalUser = user || process.env.ADMIN_EMAIL || 'midhun.neom@yopmail.com';
      const finalPass = pass || process.env.ADMIN_PASSWORD || 'Midhun1234';

      await this.email.fill(finalUser);
      await this.password.fill(finalPass);
      await this.loginBtn.click();
    }
  }
  
  module.exports = { LoginPage };
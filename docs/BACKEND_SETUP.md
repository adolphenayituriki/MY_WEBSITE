# Setting up the website dashboard

You do this once. Afterwards you edit the whole website at `https://adolpheict.vercel.app/admin`, with no code.

Until it is set up, the website keeps working with the content stored in the code.

## 1. Database: MongoDB Atlas (free)

1. Create an account at https://www.mongodb.com/cloud/atlas/register and create a free cluster.
2. Under **Database Access**, add a user with a password. Use a generated password and keep a copy.
3. Under **Network Access**, add the address `0.0.0.0/0`. Vercel has no fixed address, so this is needed. The database is still protected by the user and password.
4. On the cluster press **Connect**, choose **Drivers**, and copy the connection string. Put your real password in place of `<password>`. This is your `MONGODB_URI`.

## 2. Photos and PDFs: Cloudinary (free)

1. Create an account at https://cloudinary.com/users/register_free.
2. Open **Settings**, then **API Keys**. Copy the cloud name, the API key and the API secret.
3. Open **Settings**, then **Security**, and turn on **Allow delivery of PDF and ZIP files**. Without this, your CV and certificate PDFs upload but do not open.

## 3. Add the settings to Vercel

Open your project in Vercel, then **Settings**, then **Environment Variables**, and add:

| Name | Value |
|---|---|
| `MONGODB_URI` | The connection string from step 1 |
| `ADMIN_PASSWORD` | The password for your first sign-in. Choose a new one, at least 10 characters |
| `SESSION_SECRET` | A long random text. Create one with the command below |
| `CLOUDINARY_CLOUD_NAME` | From step 2 |
| `CLOUDINARY_API_KEY` | From step 2 |
| `CLOUDINARY_API_SECRET` | From step 2 |

```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never put these values in the code or on GitHub.

Then deploy the new code. If the code is already deployed, press **Redeploy** so that Vercel picks up the settings.

## 4. First sign-in

1. Open `/admin` and sign in with `ADMIN_PASSWORD`.
2. Press **Publish** once. This copies the current content into the database.
3. Open **Settings** and change the password.

## Using it

- **Save draft** keeps your work without showing it to visitors.
- **Preview** opens the website with your draft. Only you can see it.
- **Publish** makes it live. Visitors see it within about a minute.
- **History** keeps the last 50 published versions. Load one and publish it to go back.

## Running it on your computer

Copy `.env.example` to `.env`, fill in the values, then run `npm install` and `npm run dev`. Open http://localhost:5173/admin.

This uses the same database as the live website if you use the same `MONGODB_URI`. To practise safely, also set `MONGODB_DB=portfolio_test`.

## If you forget the password

1. In Atlas, open **Browse Collections**, then the `portfolio` database, then `settings`.
2. Delete the document whose `_id` is `admin`.
3. Sign in with the `ADMIN_PASSWORD` from Vercel, then change it again in Settings.

## What still needs a code change

- The picture and text shown when the link is shared on WhatsApp or social media (in `index.html`).
- New kinds of sections, colours and layout.

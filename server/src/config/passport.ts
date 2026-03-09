import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as LocalStrategy } from 'passport-local';
import bcrypt from 'bcryptjs';
import prisma from './database';
import { env } from './env';

// Local Strategy (email + password)
passport.use(
    new LocalStrategy(
        { usernameField: 'email', passwordField: 'password' },
        async (email, password, done) => {
            try {
                const user = await prisma.user.findUnique({ where: { email } });
                if (!user || !user.password) {
                    return done(null, false, { message: 'Email ou senha inválidos' });
                }

                const isValid = await bcrypt.compare(password, user.password);
                if (!isValid) {
                    return done(null, false, { message: 'Email ou senha inválidos' });
                }

                return done(null, user);
            } catch (error) {
                return done(error);
            }
        }
    )
);

// Google OAuth Strategy
if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    passport.use(
        new GoogleStrategy(
            {
                clientID: env.GOOGLE_CLIENT_ID,
                clientSecret: env.GOOGLE_CLIENT_SECRET,
                callbackURL: env.GOOGLE_CALLBACK_URL,
                scope: ['profile', 'email'],
            },
            async (_accessToken, _refreshToken, profile, done) => {
                try {
                    const email = profile.emails?.[0]?.value;
                    if (!email) {
                        return done(new Error('Email not provided by Google'));
                    }

                    let user = await prisma.user.findUnique({ where: { googleId: profile.id } });

                    if (!user) {
                        user = await prisma.user.findUnique({ where: { email } });
                        if (user) {
                            user = await prisma.user.update({
                                where: { id: user.id },
                                data: {
                                    googleId: profile.id,
                                    avatar: profile.photos?.[0]?.value || user.avatar,
                                },
                            });
                        } else {
                            user = await prisma.user.create({
                                data: {
                                    email,
                                    name: profile.displayName || email,
                                    googleId: profile.id,
                                    avatar: profile.photos?.[0]?.value,
                                },
                            });
                        }
                    }

                    return done(null, user);
                } catch (error) {
                    return done(error as Error);
                }
            }
        )
    );
}

passport.serializeUser((user: any, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id: string, done) => {
    try {
        const user = await prisma.user.findUnique({ where: { id } });
        done(null, user);
    } catch (error) {
        done(error);
    }
});

export default passport;

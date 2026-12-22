CREATE TABLE mail_locales(uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, locale varchar(2) NOT NULL CHECK(locale IN ('en','tr','de','es','pt')));

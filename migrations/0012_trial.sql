CREATE TABLE pilot_responses (
 uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 task text NOT NULL CHECK(task IN ('channel','market','proposal','company','brief','shortlist','review','support')),
 result text NOT NULL CHECK(result IN ('alone','assisted','stuck')),
 reason text NOT NULL CHECK(reason IN ('none','navigation','unclear','connection','data','other')),
 updated timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(uid,task),
 CHECK ((result='alone')=(reason='none'))
);
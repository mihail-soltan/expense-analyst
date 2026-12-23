import psycopg 
from psycopg.errors import UniqueViolation

from auth.utils import verify_password, hash_password
from schemas.user import User
from fastapi import status, HTTPException

async def authenticate_user(conn, username, password):
    try:
        async with conn.cursor() as cur:
            await cur.execute(
                "SELECT user_id, username, email, password_hash FROM get_user_for_auth(%s)", 
                (username,)
            )
            result = await cur.fetchone()
            if not result or not verify_password(password, result[3]):
                return None
            
            result_dict: User = {
                "user_id": result[0],
                "username": result[1],
                "email": result[2],
                "hashed_password": result[3]
            }
            return result_dict
    except Exception as e:
        print(f"Error authenticating user: {e}")

async def register_user(conn, user_data):
    hashed_password = hash_password(user_data.password)
    try:
        async with conn.transaction():
            async with conn.cursor() as cur:
                await cur.execute("SELECT * FROM register_user(%s, %s, %s)",(user_data.username, user_data.email, hashed_password))
                result = await cur.fetchone()
                return {
                "id": result[0],
                "username": result[1],
                "email": result[2]
                }
    
    except UniqueViolation as e:
        await conn.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Username or email already exists."
        )
    except Exception as e:
        await conn.rollback()
        print(f"Failed to create user: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")
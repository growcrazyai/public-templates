from src.bootstrap.first_use import initialize_database
from src.config import get_settings
from src.seed.seed import seed

initialize_database(get_settings().database_url, seed)
